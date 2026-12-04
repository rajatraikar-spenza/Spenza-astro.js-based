// Generate the CloudFront viewer-request function and its redirect table.
//
// S3's REST endpoint has no notion of a directory index, so a request for
// `/about-us/` reaches the origin as the key `about-us/` and 404s. Every page
// this build emits is `<path>/index.html`, so without this function the site is
// entirely unreachable apart from the root. That is the function's real job;
// the redirects ride along because they need the same hook.
//
// Two sources, because there are two kinds of legacy URL and they were being
// treated as one:
//
//   1. `src/data/wp-redirects.json` — WordPress' own 301s for renamed slugs.
//   2. `src/data/wp-posts.json`     — the `/blog/<slug>/` alias every post
//      carries, because WordPress served posts at `/blog/<slug>/` before the
//      category-prefixed permalink. `blog/[slug].astro` used to answer these
//      with an HTML meta refresh, which is an HTTP 200 carrying `noindex` —
//      and 114 of them still rank, holding ~10% of the site's search clicks.
//
// ---- Why the table is split ------------------------------------------------
//
// A CloudFront Function is capped at 10KB of source, and the table alone was
// already 6.9KB of that. Adding 256 aliases needs ~8KB more, so embedding them
// is not possible at any encoding — 353 keys is roughly 14KB of irreducible
// string data. The table therefore moves to a CloudFront KeyValueStore.
//
// But not all of it. 320 of the 353 keys start with `blog/`, and the remaining
// 33 fit in 2.1KB. Keeping those 33 embedded means a normal article request —
// `/mvno/mvno/`, which is ~90% of traffic — resolves with no KVS lookup at all,
// and only the legacy `/blog/` paths pay for one. Splitting on that prefix is
// what keeps the hot path free rather than putting every page view through a
// data-plane call.
//
// Writes two files, neither committed:
//   scripts/.cf-site-function.js  the function source, for create/update-function
//   scripts/.cf-redirects.json    the `blog/*` table, for the KeyValueStore
//
// Run by scripts/aws-site-host.sh.
import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PROJECT, SITE_URL } from './lib/config.mjs';

const read = f =>
  JSON.parse(readFileSync(path.join(PROJECT, 'src', 'data', f), 'utf8'));

const redirects = read('wp-redirects.json');
/** slug -> { route, category, key }; the mirror index, and the route index. */
const posts = read('wp-posts.json');
/** This repo's own decisions, which a `wp:redirects` run must not overwrite. */
const { SITE_REDIRECTS, SITE_TEMP_REDIRECTS, SITE_GONE } = await import('../src/data/site-redirects.mjs');

/**
 * Keyed on the path with both slashes stripped, so `/x`, `/x/` and `x` all
 * resolve to one entry — the same normalisation `[...wpRedirect].astro` uses,
 * and it roughly halves the table.
 */
const bare = p => p.replace(/^\/+|\/+$/g, '');

/**
 * Pages the build actually emits.
 *
 * Astro gives a named route priority over the `[...wpRedirect]` rest parameter,
 * so a redirect whose source is also a real page never fires — the page wins.
 * A CloudFront viewer-request function runs before the origin is consulted and
 * would inverse that, quietly replacing five live pages with redirects,
 * `/bookings-checkout-discovery-call-book/` and `/finance-and-hr/` among them.
 * Reproducing Astro's precedence means dropping those rules here.
 */
const DIST = path.join(PROJECT, 'dist');
if (!existsSync(path.join(DIST, 'index.html'))) {
  process.stderr.write(
    'dist/ has no index.html — build first. The redirect table is filtered\n' +
    'against the emitted pages, and without them it would shadow real routes.\n'
  );
  process.exit(1);
}
/**
 * A real page, as opposed to one of the redirect stand-ins.
 *
 * `[...wpRedirect].astro` and `blog/[slug].astro` each emit a meta-refresh page
 * per old URL unless HOST_REDIRECTS is set, so a build made without it contains
 * an `index.html` for every redirect source. Testing existence alone then marks
 * all of them as pages and drops the entire table — the function shipped with
 * zero rules and nothing said so.
 *
 * Reading the file distinguishes them: a stand-in carries the refresh meta and
 * nothing else does.
 */
const isPage = key => {
  const file = path.join(DIST, key, 'index.html');
  if (!existsSync(file)) return false;
  return !/<meta http-equiv="refresh"/i.test(readFileSync(file, 'utf8'));
};

/**
 * Every path that answers with a 301, from both sources.
 *
 * WordPress' recorded redirects are added last so an explicit rule wins over a
 * generated alias. They cannot currently collide — no slug in `wp-posts.json`
 * also appears as a `/blog/<slug>/` key in `wp-redirects.json` — but a rename
 * recorded later would, and the recorded target is the correct one.
 */
const all = new Map();
for (const [slug, entry] of Object.entries(posts)) {
  all.set(`blog/${slug}`, entry.route);
}
for (const [from, to] of Object.entries(redirects)) {
  all.set(bare(from), to);
}
// Last, so a decision made here beats a stale capture of the same path.
for (const [from, to] of Object.entries(SITE_REDIRECTS)) {
  all.set(bare(from), to);
}

// Removed for good: answered 410 by the function, so never also a redirect.
const gone = {};
for (const p of SITE_GONE) {
  gone[bare(p)] = 1;
  all.delete(bare(p));
}

const embedded = {};   // non-blog rules; held in the store, gated by FILTER below
const store = {};      // every rule, bound for the KeyValueStore
let selfReferential = 0, shadowing = 0;

for (const [key, to] of all) {
  if (!key) continue;
  // Compared bare, not literally. The table records `/blog` -> `/blog/`, which
  // is a real WordPress redirect but collapses to a rule pointing at its own
  // key once slashes are stripped — and the function would then 301 `/blog/`
  // to `/blog/` forever. The trailing-slash branch below already handles that
  // case correctly, so dropping the entry loses nothing.
  if (key === bare(to)) { selfReferential++; continue; }
  if (isPage(key)) { shadowing++; continue; }
  store[key] = to;
  if (!key.startsWith('blog/')) embedded[key] = to;
}

/**
 * Temporary (302) redirects. Few, so embedded in the function rather than the
 * store. A rule whose source is a real page again is dropped, the same as a
 * permanent one: restoring the page must not be silently undone by a stale
 * entry. Each also overrides any permanent rule for the same path.
 */
const temp = {};
for (const [from, to] of Object.entries(SITE_TEMP_REDIRECTS)) {
  const key = bare(from);
  if (!key || key in gone) continue;
  if (isPage(key)) { process.stderr.write(`temporary redirect ${from} skipped: it is a page again\n`); continue; }
  delete store[key];
  delete embedded[key];
  temp[key] = to;
}
for (const [key, to] of Object.entries(temp)) {
  const target = bare(to);
  if (target && (target in store || target in temp || target in gone)) {
    process.stderr.write(`temporary redirect ${key} -> ${to} points at another redirect source\n`);
    process.exit(1);
  }
}

/**
 * A redirect whose target is itself a redirect source costs an extra round trip
 * and loses ranking signal at each hop, and a cycle is an infinite loop in the
 * browser. Both are easy to introduce during the 44 planned merges — donor A
 * redirects to B, B is later merged into C — so they fail the build rather than
 * ship. Targets are compared bare for the same reason keys are normalised.
 */
const chains = [];
for (const [key, to] of Object.entries(store)) {
  const target = bare(to);
  if (target && (target in store || target in gone)) chains.push(`${key} -> ${to}`);
}
if (chains.length) {
  process.stderr.write(
    `${chains.length} redirect target${chains.length === 1 ? ' is' : 's are'} ` +
    `themselves redirect sources:\n` +
    chains.slice(0, 10).map(c => `  ${c}\n`).join('') +
    (chains.length > 10 ? `  ... and ${chains.length - 10} more\n` : '') +
    'Point each at its final destination instead.\n'
  );
  process.exit(1);
}

/**
 * The one hostname this site is served under, and the one it is served *from*.
 *
 * Both are alternate domain names on the same distribution and the certificate
 * covers both, so without this every URL answers 200 twice over. `ALIAS` is the
 * `www` twin of whatever `SITE_URL` names — derived rather than written down so
 * that flipping `SITE_URL` flips the direction of the redirect with it, instead
 * of leaving canonicals pointing one way and the 301 pointing the other.
 */
const CANONICAL = SITE_URL;
const canonicalHost = new URL(SITE_URL).hostname;
const ALIAS = canonicalHost.startsWith('www.')
  ? canonicalHost.slice(4)
  : `www.${canonicalHost}`;

// The embedded table outgrew the 10KB cap as each category's donors stopped
// being real pages, so the non-blog rules now live in the key-value store too.
// Looking the store up for every article view would put a data-plane call on
// the hot path, so the function carries a filter instead: a 16-bit hash of each
// non-blog source, four hex characters a rule. A request whose key hashes to
// none of them is never looked up; a hit costs one lookup, and the odd false
// positive (about 0.3% of views at 200 rules) finds nothing and falls through.
// The hash is written once as source so the build and the function agree.
const HASH_SRC = 'function hx(s){var x=5381;for(var i=0;i<s.length;i++)x=(x*33^s.charCodeAt(i))&65535;return("000"+x.toString(16)).slice(-4)}';
const hx = new Function(`${HASH_SRC};return hx`)();
const filter = [...new Set(Object.keys(embedded).map(hx))].sort().join('');

const fn = `// Generated by scripts/aws-build-cf-function.mjs — do not edit.
import cf from 'cloudfront';

// The \`blog/*\` table. Opened once per function instance, not per request.
var kvs = cf.kvs();

// Non-blog 301s are in the same store. This is a membership filter over their
// sources (see HASH_SRC in the generator), so an ordinary page request does no
// lookup at all.
var F = '${filter}';
var HS = {};
for (var i = 0; i < F.length; i += 4) HS[F.substr(i, 4)] = 1;
${HASH_SRC}

// Paths removed for good (SITE_GONE). Answered before any redirect.
var G = ${JSON.stringify(gone)};

// Temporary redirects (SITE_TEMP_REDIRECTS), answered 302.
var T = ${JSON.stringify(temp)};

// The canonical origin, and the hostname that has to be sent there.
var CANONICAL = '${CANONICAL}';
var ALIAS = '${ALIAS}';

function gone() {
  return {
    statusCode: 410,
    statusDescription: 'Gone',
    headers: {
      'content-type': { value: 'text/html; charset=utf-8' },
      'cache-control': { value: 'public, max-age=3600' }
    },
    body: '<!doctype html><title>Page removed</title><p>This page has been removed. <a href="/">Go to spenza.com</a></p>'
  };
}

/**
 * Where a table entry sends the visitor. A path takes the \`origin\` prefix; a
 * full URL on another host is already complete, and prefixing it would build
 * \`https://spenza.comhttps://docs.spenza.com/\` for a www request.
 */
function at(origin, to) {
  return to.charAt(0) === '/' ? origin + to : to;
}

function redirect(to) {
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: { location: { value: to } }
  };
}

// A 302, marked uncacheable so the page can come back without a stale hop.
function found(to) {
  return {
    statusCode: 302,
    statusDescription: 'Found',
    headers: { location: { value: to }, 'cache-control': { value: 'no-store' } }
  };
}

/**
 * The query string, rebuilt.
 *
 * A response this function *builds* does not inherit the incoming query string
 * the way a request forwarded to the origin does — \`location\` is returned
 * exactly as set. Before this, every 301 here dropped the visitor's utm_*
 * parameters, so a campaign link landing on any redirecting path arrived at
 * GA4 with no attribution at all.
 *
 * Values are passed through as received rather than re-encoded: they are
 * already percent-encoded on the wire, and encoding them again would turn a
 * %20 into %2520.
 */
function query(qsObj) {
  var out = '';
  var sep = '?';
  for (var name in qsObj) {
    var q = qsObj[name];
    // \`multiValue\` holds every value for a repeated key, the first included,
    // so it replaces \`value\` rather than supplementing it.
    if (q.multiValue) {
      for (var i = 0; i < q.multiValue.length; i++) {
        out += sep + name + '=' + q.multiValue[i].value;
        sep = '&';
      }
    } else {
      // A valueless flag — \`?gclid\` — must not gain an '='.
      out += sep + name + (q.value === '' ? '' : '=' + q.value);
      sep = '&';
    }
  }
  return out;
}

async function handler(event) {
  var req = event.request;
  var uri = req.uri;

  /**
   * Empty for a request already on the canonical host, which leaves those
   * redirects relative and unchanged.
   *
   * Prefixing every branch below rather than redirecting the host up front is
   * what holds this to a single hop: an up-front host redirect would send
   * \`www/contact\` to \`apex/contact\`, which is itself a redirect source, and
   * the visitor would pay two 301s to reach /contact-us/.
   */
  var host = req.headers.host ? req.headers.host.value.toLowerCase() : '';
  var origin = host === ALIAS ? CANONICAL : '';
  var qs = query(req.querystring);

  // Matched on the bare path so a request with or without a trailing slash
  // finds the same entry.
  var key = uri.replace(/^\\/+|\\/+$/g, '');

  if (G[key]) return gone();
  if (T[key]) return found(at(origin, T[key]) + qs);
  if (HS[hx(key)]) {
    try {
      var rt = await kvs.get(key);
      if (rt) return redirect(at(origin, rt) + qs);
    } catch (e) {
      // A false positive of the filter: no such key. Carry on to the origin.
    }
  }

  // Legacy /blog/<slug>/ aliases. Gated on the prefix so /mvno/mvno/ and every
  // other real article never reaches the store.
  //
  // Pagination is excluded by name rather than by testing for a single path
  // segment: one recorded alias is \`blog/telecom/iot-connectivity-strategies-2025\`,
  // which a segment test would silently drop.
  if (key.length > 5 &&
      key.lastIndexOf('blog/', 0) === 0 &&
      key.lastIndexOf('blog/page/', 0) !== 0) {
    try {
      var to = await kvs.get(key);
      if (to) return redirect(at(origin, to) + qs);
    } catch (e) {
      // Not in the store, or the store is unreachable. Fall through and let the
      // origin answer rather than failing the request.
    }
  }

  // Anything carrying a file extension is a real object. On the canonical host
  // it is served as-is; on the alias it still has to move, or www goes on
  // answering 200 for part of the site.
  var last = uri.substring(uri.lastIndexOf('/') + 1);
  if (last.indexOf('.') !== -1) {
    return origin ? redirect(origin + uri + qs) : req;
  }

  // The site is built with trailingSlash: 'always'. Send the slashless form to
  // the canonical URL rather than serving the same page at two addresses.
  if (uri.charAt(uri.length - 1) !== '/') {
    return redirect(origin + uri + '/' + qs);
  }

  // Canonical as a path, but on the alias host — the plain www case, and the
  // last one left.
  if (origin) return redirect(origin + uri + qs);

  // /about-us/ -> /about-us/index.html, which is the key S3 actually holds.
  req.uri = uri + 'index.html';
  return req;
}
`;

/**
 * The function as shipped: the template above minus its comments.
 *
 * The 10KB limit counts every byte of source, and the comments that explain the
 * template were about a third of it — space the redirect table needs as the
 * blog cleanup retires posts. Only whole-line `//` comments and `/** … *\/`
 * blocks are removed, so nothing inside a string or a regex literal is touched.
 */
const shipped = fn
  .replace(/\/\*\*[\s\S]*?\*\//g, '')
  .replace(/^[ \t]*\/\/.*$/gm, '')
  .replace(/\n[ \t]*(?=\n)/g, '');

const fnOut = path.join(PROJECT, 'scripts', '.cf-site-function.js');
const kvOut = path.join(PROJECT, 'scripts', '.cf-redirects.json');
await fs.writeFile(fnOut, shipped, 'utf8');
await fs.writeFile(kvOut, JSON.stringify(store, null, 0), 'utf8');

/**
 * The same table again, batched into `--puts` payloads for
 * `aws cloudfront-keyvaluestore update-keys`.
 *
 * Written here rather than sliced in the shell because the payload is an array
 * of objects and quoting that through bash is where this kind of script breaks.
 * Each call needs the store's current ETag, which changes on every write, so
 * the shell re-reads it between batches — batching is not an optimisation, it
 * is the API's shape.
 */
const BATCH = 50;
const entries = Object.entries(store).map(([Key, Value]) => ({ Key, Value }));
const batchDir = path.join(PROJECT, 'scripts', '.cf-kvs-batches');
await fs.rm(batchDir, { recursive: true, force: true });
await fs.mkdir(batchDir, { recursive: true });
const batches = [];
for (let i = 0; i < entries.length; i += BATCH) {
  const file = path.join(batchDir, `${String(i / BATCH).padStart(3, '0')}.json`);
  await fs.writeFile(file, JSON.stringify(entries.slice(i, i + BATCH)), 'utf8');
  batches.push(file);
}

const bytes = Buffer.byteLength(shipped, 'utf8');
const LIMIT = 10 * 1024;
process.stdout.write(
  `${Object.keys(embedded).length} non-blog rules (filter ${filter.length / 4} hashes), ` +
  `${Object.keys(store).length} in the key-value store` +
  (selfReferential ? ` (${selfReferential} self-referential, skipped)` : '') +
  (shadowing ? ` (${shadowing} shadowing a real page, skipped)` : '') + '\n' +
  `${(bytes / 1024).toFixed(1)}KB of ${LIMIT / 1024}KB CloudFront Function limit\n` +
  `wrote ${path.relative(PROJECT, fnOut)}\n` +
  `wrote ${path.relative(PROJECT, kvOut)} ` +
  `(${(Buffer.byteLength(JSON.stringify(store)) / 1024).toFixed(1)}KB)\n` +
  `wrote ${batches.length} upload batch${batches.length === 1 ? '' : 'es'} to ` +
  `${path.relative(PROJECT, batchDir)}/\n`
);

if (bytes > LIMIT) {
  process.stdout.write(
    '\nStill too large. The function has outgrown the cap even with every rule in\n' +
    'the key-value store; trim the function itself.\n'
  );
  process.exit(1);
}
