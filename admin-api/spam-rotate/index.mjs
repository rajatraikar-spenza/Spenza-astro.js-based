// Clears HubSpot's "Spam Submissions" form by replacing it. Runs every 15 days (EventBridge
// Scheduler, see scripts/spam-rotate-deploy.sh).
//
// HubSpot has no API for deleting a form submission; it only has one for deleting a form, and a
// form's submissions go with it. So each run:
//
//   1. creates a fresh, empty "Spam Submissions" form (no email field, so no submission ever
//      creates a contact; no notification recipients, so no submission emails anyone)
//   2. writes its guid to SSM, where the lead endpoint (admin-api/lead) reads it
//   3. deletes every older form named exactly "Spam Submissions"
//
// It stops before step 3 if 1 or 2 fails, so a bad run leaves the old form in use and loses
// nothing. The lead endpoint caches the guid for five minutes and, if HubSpot refuses a
// submission, re-reads it once, so the swap itself drops nothing either.
//
// Environment:
//   TOKEN_PARAM   SSM SecureString holding a HubSpot private app token with the `forms` scope
//   GUID_PARAM    SSM String the lead endpoint reads the current form guid from
//   DRY_RUN       "1" logs what it would do and changes nothing

export const FORM_NAME = 'Spam Submissions';
const API = 'https://api.hubapi.com/marketing/v3/forms';

let clients;
async function ssm() {
  if (clients) return clients;
  const mod = await import('@aws-sdk/client-ssm');
  clients = { mod, c: new mod.SSMClient({}) };
  return clients;
}

export const deps = {
  async getParameter(name, decrypt) {
    const { mod, c } = await ssm();
    return (await c.send(new mod.GetParameterCommand({ Name: name, WithDecryption: decrypt }))).Parameter?.Value ?? '';
  },
  async putParameter(name, value) {
    const { mod, c } = await ssm();
    return c.send(new mod.PutParameterCommand({ Name: name, Value: value, Type: 'String', Overwrite: true }));
  },
  fetch: (...a) => fetch(...a),
  now: () => Date.now(),
};

export function formDefinition(now) {
  const at = new Date(now).toISOString();
  return {
    formType: 'hubspot', name: FORM_NAME, archived: false, createdAt: at, updatedAt: at,
    configuration: {
      language: 'en', createNewContactForNewEmail: false, editable: true, allowLinkToResetKnownValues: false, lifecycleStages: [],
      postSubmitAction: { type: 'thank_you', value: 'Received' }, prePopulateKnownValues: false, cloneable: true,
      notifyContactOwner: false, recaptchaEnabled: false, archivable: true, notifyRecipients: [],
    },
    displayOptions: {
      renderRawHtml: false, theme: 'default_style', submitButtonText: 'Submit', cssClass: '',
      style: {
        fontFamily: 'arial, helvetica, sans-serif', backgroundWidth: '100%', labelTextColor: '#33475b', labelTextSize: '14px',
        helpTextColor: '#7C98B6', helpTextSize: '11px', legalConsentTextColor: '#33475b', legalConsentTextSize: '14px',
        submitColor: '#ff7a59', submitAlignment: 'left', submitFontColor: '#ffffff', submitSize: '12px',
      },
    },
    legalConsentOptions: { type: 'none' },
    fieldGroups: [{
      groupType: 'default_group', richTextType: 'text', fields: [{
        objectTypeId: '0-1', name: 'message', label: 'Spam submission (caught by the lead endpoint)', required: true, hidden: false,
        fieldType: 'multi_line_text', validation: { blockedEmailDomains: [], useDefaultBlockList: false },
      }],
    }],
  };
}

async function hs(token, path, init = {}) {
  const res = await deps.fetch(API + path, {
    ...init,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...init.headers },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HubSpot ${init.method || 'GET'} ${path || '/'} answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.status === 204 ? null : res.json();
}

/** Every live form named exactly "Spam Submissions". */
async function spamForms(token) {
  const found = [];
  let after = '';
  for (let page = 0; page < 50; page++) {
    const r = await hs(token, `?limit=100&formTypes=hubspot${after ? `&after=${encodeURIComponent(after)}` : ''}`);
    found.push(...(r.results ?? []).filter(f => f.name === FORM_NAME && !f.archived));
    after = r.paging?.next?.after;
    if (!after) break;
  }
  return found;
}

export async function handler(_event, _ctx, envOrCallback) {
  const env = envOrCallback && typeof envOrCallback === 'object' ? envOrCallback : process.env;
  const dry = env.DRY_RUN === '1';
  const token = (await deps.getParameter(env.TOKEN_PARAM, true)).trim();
  if (!token) throw new Error(`no token in ${env.TOKEN_PARAM}`);

  const old = await spamForms(token);
  if (dry) {
    console.log('[spam-rotate] dry run: would create a new form and delete', JSON.stringify(old.map(f => f.id)));
    return { dryRun: true, wouldDelete: old.map(f => f.id) };
  }

  const created = await hs(token, '', { method: 'POST', body: JSON.stringify(formDefinition(deps.now())) });
  if (!created?.id) throw new Error('HubSpot created no form');
  await deps.putParameter(env.GUID_PARAM, created.id);

  const deleted = [];
  const failed = [];
  for (const f of old) {
    if (f.id === created.id) continue;
    try { await hs(token, `/${f.id}`, { method: 'DELETE' }); deleted.push(f.id); } catch (err) { failed.push(f.id); console.error('[spam-rotate]', err.message); }
  }
  const out = { created: created.id, deleted, failed };
  console.log('[spam-rotate]', JSON.stringify(out));
  // A form that would not delete is still there next time, and is picked up then.
  return out;
}
