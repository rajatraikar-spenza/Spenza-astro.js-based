#!/usr/bin/env bash
#
# Deploy admin-api/spam-rotate: the job that swaps HubSpot's "Spam Submissions" form every 15 days,
# which is how that form's submissions are cleared (HubSpot has no API to delete a submission).
# Idempotent: run it again to update.
#
#   HUBSPOT_PRIVATE_APP_KEY=pat-eu1-... scripts/spam-rotate-deploy.sh
#
# The token needs only the `forms` scope. It is stored as an SSM SecureString and never in the
# repo or the function's environment; re-running without it keeps the stored one.
#
# Creating the schedule makes EventBridge run the job once straight away (a rate schedule with no
# start date fires on creation), so a first deploy performs a real swap within seconds and every
# 15 days after that. Updating an existing schedule does not restart that clock.
set -euo pipefail

FUNCTION="${FUNCTION_NAME:-spenza-spam-rotate}"
ROLE="${ROLE_NAME:-spenza-spam-rotate-role}"
SCHED_ROLE="${SCHED_ROLE_NAME:-spenza-spam-rotate-scheduler}"
SCHEDULE="${SCHEDULE_NAME:-spenza-spam-rotate-15d}"
REGION="${REGION:-us-east-1}"
TOKEN_PARAM="/spenza/hubspot/forms-token"
GUID_PARAM="/spenza/lead/spam-form-guid"
SRC="$(cd "$(dirname "$0")/.." && pwd)/admin-api/spam-rotate"
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"

say() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }

say "HubSpot token in SSM ($TOKEN_PARAM)"
if [ -n "${HUBSPOT_PRIVATE_APP_KEY:-}" ]; then
  aws ssm put-parameter --region "$REGION" --name "$TOKEN_PARAM" --type SecureString --overwrite \
    --value "$HUBSPOT_PRIVATE_APP_KEY" --description "HubSpot private app token (forms scope) for spenza-spam-rotate" >/dev/null
  echo "    stored"
elif ! aws ssm get-parameter --region "$REGION" --name "$TOKEN_PARAM" >/dev/null 2>&1; then
  echo "HUBSPOT_PRIVATE_APP_KEY is required on the first run" >&2; exit 1
else
  echo "    keeping the stored token"
fi

if [ -n "${SPAM_FORM_GUID:-}" ]; then
  say "Current form guid in SSM ($GUID_PARAM)"
  aws ssm put-parameter --region "$REGION" --name "$GUID_PARAM" --type String --overwrite --value "$SPAM_FORM_GUID" >/dev/null
fi

say "Execution role $ROLE"
ROLE_ARN="$(aws iam get-role --role-name "$ROLE" --query Role.Arn --output text 2>/dev/null || true)"
if [ -z "$ROLE_ARN" ] || [ "$ROLE_ARN" = "None" ]; then
  ROLE_ARN="$(aws iam create-role --role-name "$ROLE" \
    --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' \
    --query Role.Arn --output text)"
  aws iam attach-role-policy --role-name "$ROLE" --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  sleep 12
fi
aws iam put-role-policy --role-name "$ROLE" --policy-name spenza-spam-rotate --policy-document "{
  \"Version\":\"2012-10-17\",\"Statement\":[
   {\"Effect\":\"Allow\",\"Action\":\"ssm:GetParameter\",\"Resource\":\"arn:aws:ssm:$REGION:$ACCOUNT:parameter$TOKEN_PARAM\"},
   {\"Effect\":\"Allow\",\"Action\":\"ssm:PutParameter\",\"Resource\":\"arn:aws:ssm:$REGION:$ACCOUNT:parameter$GUID_PARAM\"}]}"

say "Function $FUNCTION"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
(cd "$SRC" && zip -q "$TMP/rotate.zip" index.mjs)
ENV_JSON="{\"Variables\":{\"TOKEN_PARAM\":\"$TOKEN_PARAM\",\"GUID_PARAM\":\"$GUID_PARAM\"}}"
if aws lambda get-function --function-name "$FUNCTION" --region "$REGION" >/dev/null 2>&1; then
  aws lambda update-function-code --function-name "$FUNCTION" --zip-file "fileb://$TMP/rotate.zip" --region "$REGION" >/dev/null
  aws lambda wait function-updated --function-name "$FUNCTION" --region "$REGION"
  aws lambda update-function-configuration --function-name "$FUNCTION" --region "$REGION" --environment "$ENV_JSON" >/dev/null
  aws lambda wait function-updated --function-name "$FUNCTION" --region "$REGION"
else
  aws lambda create-function --function-name "$FUNCTION" --region "$REGION" --runtime nodejs22.x --handler index.handler \
    --role "$ROLE_ARN" --zip-file "fileb://$TMP/rotate.zip" --timeout 60 --memory-size 128 --environment "$ENV_JSON" >/dev/null
  aws lambda wait function-active --function-name "$FUNCTION" --region "$REGION"
fi
FN_ARN="arn:aws:lambda:$REGION:$ACCOUNT:function:$FUNCTION"

say "Scheduler role $SCHED_ROLE"
SCHED_ARN="$(aws iam get-role --role-name "$SCHED_ROLE" --query Role.Arn --output text 2>/dev/null || true)"
if [ -z "$SCHED_ARN" ] || [ "$SCHED_ARN" = "None" ]; then
  SCHED_ARN="$(aws iam create-role --role-name "$SCHED_ROLE" \
    --assume-role-policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Service\":\"scheduler.amazonaws.com\"},\"Action\":\"sts:AssumeRole\",\"Condition\":{\"StringEquals\":{\"aws:SourceAccount\":\"$ACCOUNT\"}}}]}" \
    --query Role.Arn --output text)"
  sleep 12
fi
aws iam put-role-policy --role-name "$SCHED_ROLE" --policy-name invoke --policy-document \
  "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":\"lambda:InvokeFunction\",\"Resource\":\"$FN_ARN\"}]}"

say "Schedule $SCHEDULE (every 15 days)"
TARGET="{\"Arn\":\"$FN_ARN\",\"RoleArn\":\"$SCHED_ARN\",\"RetryPolicy\":{\"MaximumRetryAttempts\":3}}"
if aws scheduler get-schedule --name "$SCHEDULE" --region "$REGION" >/dev/null 2>&1; then
  aws scheduler update-schedule --name "$SCHEDULE" --region "$REGION" --schedule-expression "rate(15 days)" \
    --flexible-time-window Mode=OFF --target "$TARGET" >/dev/null
else
  aws scheduler create-schedule --name "$SCHEDULE" --region "$REGION" --schedule-expression "rate(15 days)" \
    --flexible-time-window Mode=OFF --target "$TARGET" \
    --description "Swap HubSpot's Spam Submissions form, clearing its submissions" >/dev/null
fi

if ! aws ssm get-parameter --region "$REGION" --name "$GUID_PARAM" >/dev/null 2>&1; then
  say "No form yet: running the job once to create it"
  aws lambda invoke --function-name "$FUNCTION" --region "$REGION" "$TMP/out.json" >/dev/null && cat "$TMP/out.json"; echo
fi
echo "Done. Current form: $(aws ssm get-parameter --region "$REGION" --name "$GUID_PARAM" --query Parameter.Value --output text)"
