## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Who owns what

**WordPress owns blog posts and case studies. Nothing else.** It is a headless
CMS for those two content types and no more.

Everything else — the marketing pages, the header and footer, the calculators,
the styling, every piece of UI — is owned by this codebase. Change it here,
directly, in the file that renders it. Do not change it in WordPress, and do not
route an edit through a build-time rewrite so that it "survives the next mirror
run": there is no next mirror run.

The mirror was a one-time import. `src/partials/**`, `public/scripts/page/**`
and `src/data/wp-*.json` began life as generated files, which is why they read
like machine output, but they are **source now** — edit them like any other
file in the repo.

That makes the `wp:*` mirroring scripts dormant, and two of them dangerous:
`wp:content` and `wp:resync` overwrite `src/partials/**` from WordPress and
would silently discard everything since the import. Do not run them. The ones
that remain in use are the headless-blog and deployment paths — `wp:posts`,
`wp:media-sync-s3`, `wp:media-manifest`, `wp:verify-dist`, `wp:audit*`.

## Layout rules for every page

Two rules hold on every page, and any change to a page or any new page must
keep them. Check both before calling a layout change done.

**1. One content rail.** The header, the hero, every section and the footer
share one content width, so scrolling reads as one straight road with no
section stepping in or out. It is the footer's measure: 1280px of content,
centred, never closer than 20px to the window edge.

- The tokens are in `src/styles/rail.css` (loaded by `SiteNav`, so on every
  page): `--rail` (1280px), `--rail-pad` (20px), `--rail-box` (the two
  together). A section's container takes `max-width: var(--rail-box)` and
  `padding-inline: var(--rail-pad)`; a bordered or filled card spanning a
  section takes `max-width: var(--rail)`, so its edge sits on the line. Never
  hard-code a container width (1140, 1200, 1240…) or a side padding.
- `rail.css` also puts the Elementor pages on the rail (top-level containers,
  legacy sections and columns, card rows, the legal template). A new Elementor
  page gets that for free; a hand-built page uses the tokens.
- A padding shorthand (`padding: 88px 0`) on a rail container zeroes its side
  padding. Set `padding-block` instead — that bug once set the hub heroes
  20px wider than everything under them.
- Hub pages also share one column split from the hero down (`--split`,
  `--split-gap` in `hub.css`), so the right-hand column starts on one line.
  A new two-column hub section uses them.
- Centred narrow blocks (a centred heading, a single form, the 404) are fine;
  what must not happen is a left-aligned section whose edge is off the line.
- The blog post template's article and sticky sidebar keep their own widths
  and gap; the rail rules that grow columns are scoped to pages.

**2. Every section fits the window.** On a desktop (961px and up) each section
— heading to last line — fits in the window under the 64px header, so nothing
is cut off while it is in view, from 1280x720 to 1920x1080. A tall screen keeps
the design as drawn; a laptop gets it closed up. This is
`src/scripts/fit-window.js`, in two forms:

- **Hand-tuned** (home page, hub pages): the section's CSS closes up its
  measures by a factor `--k` (`calc(88px - 60px * var(--k))`), and
  `fitWindow()` finds the least `--k` that fits. Mark the section `data-fit`,
  the block to fit `data-fit-box` (several for stacked rows; a heading that
  belongs with the row after it adds `data-fit-with-next`), and a tabbed
  section's panels with `data-fit-variants` so its tallest tab is measured.
  `hub.js` marks every hub section itself. When adding a section to these
  pages, give its vertical measures a `--k` term.
- **Automatic** (everything else): `<WpLayout fit>` puts `data-fit-auto` on
  `<main>`, and `fitAuto()` closes up each too-tall section's own spacing,
  card padding and headings by the least amount that fits. A section that
  cannot fit even fully closed up (a long list) is left as drawn. The seven
  Solutions pages and Support use it; **add `fit` to any new marketing page.**
  An illustration built to fixed proportions (the Support page's call card)
  opts out with `data-fit-keep`, or closing up its spacing breaks it.
- A card must grow with its content, never clip it. Fixed heights on cards
  (the old 560px customer-proof cards cut their stories off at 800px tall)
  are the thing to avoid.
- Tablet and phone layouts stack, and are exempt.

To verify, load the page at 1280x720, 1366x768, 1470x800, 1440x900 and
1920x1080 and check that every section (each `data-fit-box`, or each
grandchild of `<main>` on a `fit` page) is no taller than the window minus
64px, and that no text runs past the edge of a card. Content-visibility defers
off-screen sections, so scroll through the page before measuring.

## WordPress mirror (historical)

The site began as a faithful mirror of `preprod.spenza.com`. That is why the
markup looks the way it does, and the constraints below still explain the code
even though the import itself is finished. See README.md for the architecture.

- Mirrored pages use `WpLayout.astro`, which loads the exact stylesheet set the
  WordPress page loaded, **in order** — Elementor's cascade depends on it.
- That stylesheet set is served as two purged bundles built by
  `npm run wp:optimize-css` (shared tier + per-page inline tier, in that order).
  Re-run it after anything that changes markup or CSS, or pages keep stale
  bundles. `WpLayout` falls back to the raw ordered list for any page the
  optimiser skipped.
- Origins are env-driven via `scripts/lib/config.mjs` (`WP_ORIGIN`,
  `MEDIA_ORIGIN`, `SITE_URL`) — see `.env.example`. Never hardcode a host in a
  script; `rewriteWpUrls`/`wpMediaRe` are the shared helpers.
- `MEDIA_ORIGIN` must never point at the WordPress host: preprod serves
  `Disallow: /`, so blog images hosted there would be uncrawlable.
- `src/partials/**` and `src/data/wp-*.json` were generated by the import and
  are source now — edit them directly. (This rule used to say the opposite.)
  Re-run `wp:optimize-css` after a markup or CSS change so the purged bundles
  match what the pages actually contain.
- Inline `<style>` blocks must be extracted from the **whole document**, not just
  `<head>` — WPCode snippets put real layout CSS in the body.
- The site's own behaviour lives in footer inline scripts, extracted per page to
  `public/scripts/page/<slug>.js`. Elementor's jQuery runtime is replaced by
  `public/scripts/wp-shim.js`.
- Blog posts live at `/<category>/<slug>/`, matching WordPress. Do not move them.
- Day archives at `/YYYY/MM/DD/` are mirrored where `wp:archives` captured them
  and generated from the collection where it did not, by
  `src/pages/[year]/[month]/[day].astro` — a captured page always wins. That is
  what lets a post's date always be a link; before it, a post published since
  the last mirror run rendered its date as plain text.

## Headless blog (in progress)

Post *content* now comes from WordPress via WPGraphQL, not the mirror:

- `src/loaders/wp-posts.mjs` is an Astro Content Layer loader; query it with
  `getCollection('posts')`. Schema in `src/content.config.ts`.
- **GET, never POST.** A WAF returns 403 for POST to `/graphql`. Queries go in
  the URL, so keep them small and paginate — never interpolate a large value.
- Incremental: an index pass reads `slug`+`modified`, and only changed posts are
  refetched. Bump `SCHEMA_VERSION` in the loader whenever the record shape
  changes, or stores built before a field will silently lack it.
- WordPress URLs are rewritten in `content` (root-relative) and in Yoast's
  `fullHead` (absolute — canonicals and schema `@id`s must stay absolute).
  Both plain `https://host/` and JSON-escaped `https:\/\/host\/` forms occur;
  fix both or the schema graph keeps naming WordPress.
- `ArticleLayout.astro` renders a post by filling `partials/post-shell.html` —
  the Elementor single-post template with its data-bearing widgets replaced by
  `<!--SLOT:name-->` markers. Regenerate with `npm run wp:post-shell` if the
  marketing team edits that Elementor template. Filling the real template is
  what gives visual parity: hand-authored markup would not match the mirrored
  CSS, which keys off Elementor's wrappers and element ids.
- Element ids in that template are stable across all 256 posts (they belong to
  the template, not the post), which is why one shell serves every post.
- **Known gap:** three widgets (`summary`, `keyPoints`, `spenzaBlock`) are
  rendered by a shortcode reading a field WPGraphQL does not expose, so they
  render empty. Slots exist and will fill once that field is registered.
- **Every post is headless now.** `HEADLESS_ALL = true` in
  `src/data/headless-slugs.ts` and `/<category>/<slug>/` renders through
  `ArticleLayout`. The rollback is per-post: add a slug to `MIRROR_ONLY` and it
  falls back to its mirrored partial, provided that partial still exists.
- Post bodies never pass through `partial-rewrites-plugin.mjs` — they come from
  the loader, not from `src/partials/`. Anything that rewrites markup must go in
  `scripts/lib/html-perf.mjs`, which both paths call. Putting it in only one
  covers about half the site, and not the half you would guess: the 30MB product
  videos and every YouTube embed are in posts.
- `MEDIA_ORIGIN` is part of the loader's cache digest, along with `SITE_URL`.
  Anything else baked into a stored record must be added there too, or a changed
  environment silently reuses records rewritten for the old one.
- After any change to the pipeline, run:
  `npm run build && npm run wp:audit && npm run wp:audit-links`
  then `npm run wp:verify-dist` — the audits crawl a preview server and check
  what pages link to; only `wp:verify-dist` catches a reference that resolves
  locally today and 404s once media stops being deployed.
- `.wp-cache/` holds a live WordPress session cookie. It is gitignored — never
  commit it. WordPress expires it after 48h unless the login used "Remember Me"
  (then 14 days). A stale cookie does not fail loudly — the scripts mirror login
  pages instead — so run `npm run wp:check-session` before any `wp:*` mirroring
  run. Only the mirror needs it; the headless loader is anonymous.
  Rebuild the jar from DevTools values with `npm run wp:make-cookie`.
  Do not test a session against `/wp-json/wp/v2/users/me`: cookie auth needs an
  `X-WP-Nonce` there, so it answers 401 even for a valid session.
- `LIMIT=n npm run wp:posts` deliberately skips writing `wp-posts.json` — that
  file is the route index and is rebuilt from scratch, so a partial run would
  delete blog routes. After one, restore with `ONLY_MISSING=1 npm run wp:posts`,
  which reindexes from the partials on disk without refetching.

## Lead capture (forms)

Six submittable forms survive the mirror, all of them Gravity Forms on
WordPress, all keyed by their Gravity Forms id:

| id | What | Where | HubSpot form |
| :- | :--- | :---- | :----------- |
| 19 | Book A Free Demo | 14 marketing pages, every post, every day archive | `#gform_19` |
| 15 | Get Started popup | `chrome/demo-popup.html`, the post template, and inline on the home page | `#gform_15` |
| 20 | Contact Us | `contact-us`, `support` | `#gform_20` |
| 5  | Mobility policy download | `mobility-policy` | `#gform_5` |
| 21 | MVNO calculator report | `mvno-calculator` | `#gform_21` |
| 16 | Download PDF popup | inside one post's body, from WordPress | `#gform_16` |

`.e-search-form` (202 of them) is site search, and `#mvnoCalculator` never
submits — neither is a lead form.

The home page's inline copy of form 15 ("See Spenza in action") is selected by
`data-hs-form="15"` rather than `id="gform_15"`, because the popup on the same
page already owns that id. Same fields, same HubSpot form, same WordPress entry
and notifications; GA tells the two apart by `placement`.

- They post straight to HubSpot from the browser, via
  `public/scripts/hubspot-forms.js`. Static hosting has nowhere else to send
  them: `action` points at a page that no longer runs PHP and `target` is a
  hidden iframe, so before this every one of them swallowed the lead silently.
- **Not** HubSpot's tracking script. `js-eu1.hs-scripts.com` is ~180KB, and its
  "collected forms" feature is what produced the field losses below.
- **The confirmation and sales-alert emails are Gravity Forms', not HubSpot's.**
  WordPress holds 13 active notifications across the six forms — an "Admin
  Notification" each, plus a client reply sent to the form's own email field
  and BCC'd to sales@, vinay@, siva.sai@ and kumar.jyanav@spenza.com. Form 20
  has seven on its own: one admin alert and six client replies chosen by the
  `input_10` dropdown. HubSpot cannot send these and never did — a *collected*
  form has no follow-up email and no notification list to configure — so a
  build that posts only to HubSpot captures every lead and mails nobody. That
  is the whole of the "form works, no email arrives" symptom; nothing is
  misconfigured on the HubSpot side, and nothing there can fix it.
- `WP_FORMS_ORIGIN` turns those emails back on: the browser replays the
  submission to WordPress unchanged (whole `FormData`, so `gform_submit`,
  `is_submit_<id>` and the `state_<id>` token all survive) and Gravity Forms
  does the rest. Empty by default. Fire-and-forget by necessity — WordPress
  sends no CORS headers, so the response is opaque and this can only report
  that it *sent*. `ak_js` is restamped with `Date.now()`, because the mirror
  froze one page's Akismet timestamp into the markup and a submission Akismet
  scores as spam is stored as spam and notifies no one.
- Before setting it, the WordPress host must answer **anonymous POSTs**. That
  is now true — `WP_FORMS_ORIGIN=https://preprod.spenza.com` is set as a repo
  variable and the replay reaches Gravity Forms — but it was not always, and a
  host that goes back behind Hostinger Tools' "Coming Soon" page silently stops
  every notification again.
- **A lead produces two alerts, and the Gravity Forms one is the poorer.**
  HubSpot still sends its own "You've got a new submission on the Collected
  Forms" mail for an API submission, so nothing was lost by adding the replay —
  what arrived alongside it was the Gravity Forms default, which on all six
  forms was `{admin_email}` as the sender, an empty Reply-To, and `{all_fields}`
  as the entire body. All six now carry a From *Name*, a Reply-To pointing at
  the lead, the lead's address in the subject, and a body that names the form,
  the page, the time and where to look the person up.
- **Do not "fix" the sender by moving it to `sales@spenza.com`.** It is the
  obvious move — the address is real, it is what the client replies use, and it
  makes the alert stop looking like a stray server address. It also stops the
  mail arriving at all. Measured, not assumed: the same form, the same hour,
  the same recipients, the only change being the From — `sales@spenza.com`
  vanished silently twice, `{admin_email}` arrived in three seconds. That
  address is Google Workspace, this mail leaves a Hostinger server with no
  SPF or DKIM covering it, and Google quarantines unauthenticated mail claiming
  its own domain rather than bouncing it, so the failure is invisible from
  WordPress. The From has to stay on a domain the sending host is authorised
  for; **`fromName` is what makes it presentable, and costs nothing.**
- The consequence worth watching: the client replies *are* sent as
  `Spenza <sales@spenza.com>` and so are exposed to exactly that. Their BCC
  copies stopped reaching sales@ after 21 Aug. Whether leads on other hosts
  still receive theirs is untested — an authenticated relay is what settles it.
- **Mail does *not* go out through Easy WP SMTP.** The plugin is active and
  configured, but every message is `X-Mailer: PHPMailer` straight out of
  Hostinger's PHP into MailChannels, and none of its forced From/Reply-To
  settings apply — so it is not intercepting `phpmailer_init`. Do not simply
  "turn it on": as saved it would rewrite every sender to
  `Richard Neville <sales@preprod.spenza.com>`, replace the Reply-To that
  points at the lead, and dial `smtp.gmail.com:465` with encryption set to
  **none**, which cannot connect. Relaying through an authenticated sender is
  still the only thing that ends the DMARC failure for good.
- **A replayed submission loses which page the lead came from.** Gravity Forms
  files an entry against the URL the POST arrives at, and that is the mirrored
  `action` — which for the popup is `/` on every one of the ~270 pages it
  appears on. HubSpot keeps the real page (`context.pageUri`), which is why its
  alert could name the page and Gravity Forms' could not. `hubspot-forms.js`
  therefore sends `spenza_source_url` and `spenza_page_title` alongside the
  form, and `wordpress/mu-plugins/spenza-form-source-url.php` writes the first
  onto the entry so `{embed_url}` names the page the visitor actually saw.
  Without that file installed the tag still resolves — to the preprod replay
  target, which is wrong rather than absent.
- The portal is on **EU1**. Submissions go to `api-eu1.hsforms.com`; the US
  host answers 404 for an EU portal. The management API is `api.hubapi.com`
  either way, which is why only the runtime carries a region.
- **The targets are the existing collected forms**, not new ones — the records
  HubSpot built by scraping these same pages, which is why they are named after
  CSS selectors. A lead therefore lands where its ~395 predecessors did.
- **A collected form's field list is an allowlist, and it rejects by staying
  quiet.** Send a field outside it and the API answers `200 OK`, the contact is
  created, and the field is absent. Confirmed by submitting surname, mobile and
  a dropdown answer to `#gform_20` and reading the contact back: email,
  firstname, company, nothing else. So a `200` proves delivery of nothing, and
  `npm run hs:check` is the only way to know the two lists still agree. Run it
  after touching either side; with a `forms`-scoped token it compares field by
  field, without one it checks the guids resolve.
- That list cannot be widened — HubSpot owns it and only extends it when its
  tracking script sees a new input. So **form 20 loses mobile, surname and
  "Which solution are you interested in?", and form 5 loses company and
  headcount**. Each is recorded in an `unsent` array on its entry. The other
  four lose nothing. Buying those fields back means moving that form onto a
  real HubSpot form, and nothing else does.
- Form 20's dropdown is the expensive loss: on WordPress it picks which of six
  replies the visitor gets. It has never reached HubSpot, before this or after.
- Anything the script adds to the page at runtime must be styled in
  `wp-polish.css`, never with Gravity Forms' own classes. `.validation_message`
  and friends only appear in markup WordPress renders *after* a submit, so no
  mirrored page contains one and `wp:optimize-css` purges their rules out of
  every bundle.
- Form 21 is the odd one: the calculator owes the user a file, and its page
  script waits for Gravity Forms' `gform_confirmation_loaded` before starting
  the download. That is a jQuery event, and nothing here ships jQuery, so the
  runtime dispatches it natively with the form id on `detail`. The export
  libraries it needs (jsPDF, autotable, SheetJS) are vendored under
  `public/vendor/` and fetched per format on demand — WordPress loads all
  1.28MB of them on every view of that page.

### Suspected spam

The lead Lambda (`admin-api/lead`, `spenza-lead`) quarantines suspected spam
(`spam.mjs`: Tor, random text, honeypot, too fast). With `SPAM_ALERT=0`, as live,
a quarantined lead **emails nobody** (no alert, no client reply, no conversion event).
It goes to HubSpot's **"Spam Submissions"** form and to `s3://spenza-leads-archive/spam/`.

- The form has no email field, so HubSpot creates no contact, and no notification
  recipients. Everything is in its one `message` field, first line
  `email · form · reasons`.
- HubSpot has no API to delete a submission, so `admin-api/spam-rotate` (EventBridge
  Scheduler, `rate(15 days)`) **replaces the form**: it creates a new one, writes its guid to SSM
  `/spenza/lead/spam-form-guid` (which the lead Lambda reads, cached 5 min), then deletes the
  old one. So the form's id changes every 15 days. Find it by name. The token
  (forms scope) is the SSM SecureString `/spenza/hubspot/forms-token`. Deploy with
  `scripts/spam-rotate-deploy.sh`.
- The bucket expires `spam/` after 15 days. `leads/` (real leads) is never expired.

## Hub pages (UX Hub, Telecom Hub, Control Hub)

Built from components like the home page, not from partials:
`components/hub/` (shared sections plus one folder per hub),
`styles/hub.css` + `styles/hub-<hub>.css`, `scripts/hub.js`, and the copy
shared components render in `data/hubs.ts`.

- **The product videos never load with the page.** The poster is a button; a
  `<template>` holds the `<video>`, hover/touch mounts it with
  `preload="metadata"`, the click plays it. Don't add `preload`, `autoplay` or
  a `poster` image to it — each one moves bytes back into page load.
- Encoded by `npm run hub:videos -- "<folder with the masters>"`: AV1, HEVC
  and H.264, 720p for phones and 1080p otherwise, each re-encode refused below
  VMAF 95, the 1080p H.264 file being the master untouched. It rewrites
  `public/videos/hubs/` and `data/hub-videos.json`. Names carry a digest and
  `/videos/*` is cached for a year (`_headers` and the immutable pass in
  `aws-site-host.sh`), so a new cut must go through the script, never be
  copied over a file.
- WordPress CSS is the home page's shared bundle plus the hubs' inline tier,
  pinned in `wp-optimize-css.mjs`. The hubs' old bundles carried generic class
  rules that hit this design; the home bundle was checked to have none.
- The demo form is the home page's: Gravity Forms 15 (email + phone) by
  `data-hs-form="15"`.
- The player has no download option (`controlslist="nodownload"`, and the
  right-click menu is suppressed).
- Astro collapses whitespace in markup and reads `{}` as expressions, so the
  one `white-space: pre` code sample (Telecom's Platform) is a string set as
  HTML.

## Analytics

**GA4 and Microsoft Clarity both load on page open, for every visitor, before
any interaction.** There is no consent gate, and no cookie notice either — the
bar that used to sit at the foot of every page was removed from the whole site
on request. Nothing about what is measured changed with it.

- `src/components/Analytics.astro` is the whole feature: the GA4 pair and
  Clarity's snippet. Rendered by all three layouts, which is every page except
  the 367 redirect stand-ins — those bounce in milliseconds, and tagging them
  would log a phantom zero-second session for each and split the real one that
  follows.
- **Ungated and unannounced is a decision, not a bug.** It was asked for that
  way, to collect the maximum, with the trade-off stated: `gtag.js` sets
  `_ga` and Clarity sets `_clck`/`_clsk`/`CLID` on the first
  request, so the site measures without informing — the arrangement
  ePrivacy/GDPR consent rules exist to prevent — and the HubSpot portal being on
  EU1 says the audience includes the EU. Do not "fix" it silently.
- **If a notice or consent ever comes back**, the honest shape is a stored
  answer that gates both tags plus a bar offering Accept and Reject, in the same
  change. A bar whose buttons are wired to nothing tells the visitor a choice
  was recorded when none was, which is worse than no bar — a compliance gap is a
  fine, a fake control is the aggravating factor on top of it. The removed
  implementation (`public/scripts/consent.js` and its storage) is in git
  history.
- Both inline blocks must stay `is:inline`. The tags time a session from the
  moment they run, and Astro's default is to hoist a component `<script>` into
  a bundle, which would defer them behind it.
- **The OpenAI (ChatGPT Ads) Measurement Pixel** loads the same way, ungated,
  from the same component (`OAI_PIXEL_ID`, pixel `U7MFXrymQuC42hGkZ8iLv7`).
  It sends only what is `measure`d: `page_viewed` on every page, and
  `lead_created` from `hubspot-forms.js` when HubSpot confirms a *lead*
  submission — not a newsletter signup or PDF, the same split GA4's names make.
  It sets `__oppref` (the ad click id from `?oppref=`) and `__obref`.
  `debug: true` was removed after verification; add it back only to debug
  locally — it logs every SDK step to each visitor's console. Docs:
  https://developers.openai.com/ads/measurement-pixel
- **Each lead is also sent server-side** through OpenAI's Conversions API, by
  `wordpress/mu-plugins/spenza-oai-conversions.php` on the lead endpoint's
  `gform_after_submission`. The key lives only in `wp-config.php`
  (`SPENZA_OAI_CAPI_KEY`); without it the plugin does nothing. `hubspot-forms.js`
  makes one event id per lead, gives it to the pixel as `event_id` and posts it
  to the endpoint as `spenza_oai_event_id` with the `__oppref`/`__obref`
  cookies, so OpenAI counts the two copies once. Failures land in the PHP error
  log as `[spenza-oai]`. Docs: https://developers.openai.com/ads/conversions-api
- **Both copies carry the lead's hashed email.** The server sends
  `emails_sha256`; the browser re-runs `oaiq("init", { user: { email_sha256 } })`
  just before `measure`, hashing in the page with `crypto.subtle` (trim,
  lowercase, SHA-256 hex — identical on both sides). The raw address never goes
  to OpenAI. Like the pixel itself this is ungated: if a consent gate ever comes
  back, `oaiq("consent", false)` before `init` belongs in the same change.
- **Attribution (UTM) lives in the same component.** `Analytics.astro` tags the
  Login / Start-free-trial links, keeps first/last-touch UTMs in `.spenza.com`
  cookies, and fires `cta_click`; `hubspot-forms.js` posts each lead's
  attribution to the companion HubSpot form (the collected lead forms would
  silently drop the fields). Naming convention, the app team's half and the
  GA4 setup are in `docs/utm-attribution.md`.
- WordPress preprod carries its own Google stack (three GTM containers,
  `G-001C6D3F2C` and `G-MC7V4KNGD`), and the mirror strips all of it — see the
  `/dataLayer|gtag\(/` rule in `scripts/lib/inline-scripts.mjs`. The tags this
  site ships are the ones in `Analytics.astro` and nothing else, so a container
  added in WordPress will never appear here.

## Deployment

The build is environment-driven. Nothing about it is host-specific except the
two files it writes into `dist/`.

| Variable | Effect |
| :------- | :----- |
| `SITE_URL` | Canonicals, Open Graph, sitemap. Defaults to production. |
| `WP_ORIGIN` | Where post content is fetched from. Defaults to preprod. |
| `MEDIA_ORIGIN` | Serves media, and drops 2.2GB from `dist`. |
| `NOINDEX=1` | `Disallow: /` plus `X-Robots-Tag`. Set on every preview. |
| `HOST_REDIRECTS=1` | Stop emitting the 86 HTML redirect stand-ins. |
| `CLARITY_PROJECT_ID` | Microsoft Clarity tag. Empty ships no analytics. |
| `GA_MEASUREMENT_ID` | GA4 tag, ungated. Empty on previews, or they count as real traffic. |
| `OAI_PIXEL_ID` | OpenAI (ChatGPT Ads) Measurement Pixel, ungated. Empty ships no pixel. |

- `NOINDEX` is opt-*out* on purpose. A staging site that slips into the index is
  fixable; a production site that ships `Disallow: /` deletes itself from Google
  and gives no signal. The build warns when `SITE_URL` is overridden and
  `NOINDEX` is not set, which is the shape of a preview deploy that forgot.
- **The apex is canonical; `www` is a redirect and must stay one.** Both are
  alternate domain names on the same distribution and the certificate covers
  both, so without the redirect every URL answers 200 twice and only the
  canonical tag decides which Google counts. The viewer-request function reads
  the host to redirect *from* out of `SITE_URL` — it is the `www` twin of
  whatever that names — so the two cannot drift apart. Never delete the `www`
  DNS record: ~1000 indexed URLs and every backlink still name it.
- The function folds the host into each redirect branch rather than redirecting
  it up front, which is what holds every `www` request to a single 301. Sending
  `www/contact` to `apex/contact` first would cost a second hop, because that
  path is itself a redirect source. It also rebuilds the query string by hand:
  a response a CloudFront Function *builds* does not inherit one, and before
  this every 301 here silently dropped the visitor's `utm_*` parameters.
- `astro:build:done` writes `_redirects` and `_headers` (Cloudflare Pages and
  Netlify share the format; Vercel wants the same rules in `vercel.json`),
  prunes stylesheets nothing links to, stamps every `/scripts/*.js` reference
  with a digest of the file, and drops the media trees when `MEDIA_ORIGIN` is
  set. See `scripts/lib/host-files-integration.mjs`.
- **Anything served from a stable URL with a long `max-age` needs versioning.**
  `/scripts/*` is a month; the build now appends `?v=<digest>` to every script
  `src` so a fix reaches returning readers on their next page load. Files
  referenced by hand from a layout — the favicons — carry a manual `?v=` and
  have to be bumped when their bytes change. Without it a change ships, the CDN
  serves it, and nobody who has been here before ever asks for it.
- Media lives in S3 behind `media.spenza.com`. `scripts/aws-media-host.sh`
  builds and verifies that stack; run it with no arguments for the steps.
- **New posts publish new images.** They are not in the bucket and the build
  will not warn you. Run `npm run wp:blog-media-sync`, then `aws s3 sync … 
  --size-only`, then build. Wire the first two into the deploy job.
- `npm run wp:fonts` mirrors any Google Fonts the markup still requests. It
  scans `dist` as well as the repo, because a font requested only by a post body
  does not exist on disk until a build has run — so it is build, scan, build.

## Publishing

`.github/workflows/publish.yml` rebuilds from WordPress and deploys. Three
things start it:

- **A post changing in WordPress.** `wordpress/mu-plugins/spenza-deploy-hook.php`
  sends a `repository_dispatch` on publish, edit, unpublish, trash and delete.
  It drops a repeat within 90 seconds, so the run waits 95 seconds before
  reading WordPress — a publish-then-fix-a-typo builds the fixed version.
- **A merge to main** (`push`), except docs and `wordpress/**`. Before this
  every merge needed a manual run.
- **The schedule**, at :13 and :43, as a backstop only. GitHub runs scheduled
  jobs late or not at all when busy — on `*/30` it fired every 3-5 hours —
  so nothing should depend on it. It deploys only if WordPress reports a
  change.

`workflow_dispatch` (with `force`) is still there for a deploy by hand.

- **Only blog posts and case studies come from WordPress.** The marketing pages,
  the header/footer and the archives live in this repo and are changed here. An
  editor changing the homepage in Elementor will not see it appear, and should
  not expect to — that page is no longer WordPress'.
- The content store is `node_modules/.astro/data-store.json`, not `.astro/` —
  that holds generated types only. Caching the wrong path looks like it works
  and silently refetches all 259 posts every run.
- `wp:media-sync-s3` diffs against the bucket, not `public/` — a CI runner has
  no media, so the local diff would re-download 2.2GB every run. It also fetches
  each new image's WebP twin and rewrites the manifest from the bucket.
- The deploy short-circuits on a content hash stored at `s3://spenza-site/
  .deploy-hash`. Builds are byte-reproducible, so an unchanged site costs no S3
  writes and no invalidation — `aws s3 sync` alone would report everything as
  changed, because it compares mtime and every build rewrites every file.
- Secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, scoped to
  `.github/ci-iam-policy.json`. Environment is set through repo *variables*
  (`SITE_URL`, `NOINDEX`, …) so staging and production differ by configuration
  rather than by a code change.
