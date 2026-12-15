// "Check eSIM Support by IMEI" on /esim-compatibility-checker/.
//
// Everything happens in the browser: the IMEI is checked (length and Luhn
// digit), its first 8 digits (the TAC, which the GSMA allocates per model) are
// looked up in a table the page downloads on first use, and the IMEI itself is
// never sent anywhere. The table (public/data/esim-tac-<yyyy-mm>.json, see its
// _about) is partial by design: only TACs the published carrier lists agree
// on, so an unknown TAC sends the visitor to the model search and the *#06#
// EID check rather than guessing. /data/* is cached, so a rebuilt table gets
// a new file name.

const TABLE_URL = '/data/esim-tac-2026-12.json';
let table = null;
let loading = null;

/** Fetch the table once; resolves to {} if it cannot be loaded. */
function loadTable() {
  if (table) return Promise.resolve(table);
  if (!loading) {
    loading = fetch(TABLE_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((data) => {
        const map = {};
        for (const [b, m, e, n, list] of data.models) {
          const entry = { b, m, e, n };
          for (const tac of list.split(' ')) map[tac] = entry;
        }
        return (table = map);
      })
      .catch(() => { loading = null; return {}; });
  }
  return loading;
}

function luhnDigit(base) {
  let sum = 0;
  for (let i = 0; i < base.length; i++) {
    let d = base.charCodeAt(base.length - 1 - i) - 48;
    if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Classify what was typed. Exported for the tests. */
export function checkImei(raw, TABLE = table || {}) {
  const digits = String(raw).replace(/[\s\-./]/g, '');
  if (!digits) return { kind: 'empty' };
  if (!/^\d+$/.test(digits)) return { kind: 'bad', reason: 'chars' };
  let imei;
  if (digits.length === 15) {
    if (luhnDigit(digits.slice(0, 14)) !== +digits[14]) {
      return { kind: 'bad', reason: 'luhn', expected: luhnDigit(digits.slice(0, 14)) };
    }
    imei = digits;
  } else if (digits.length === 14) {
    imei = digits + luhnDigit(digits); // IMEI without its check digit
  } else if (digits.length === 16) {
    imei = digits.slice(0, 14) + luhnDigit(digits.slice(0, 14)); // IMEISV
  } else {
    return { kind: 'bad', reason: 'length', length: digits.length };
  }
  const tac = imei.slice(0, 8);
  const hit = TABLE[tac];
  return hit
    ? { kind: 'match', imei, tac, brand: hit.b, model: hit.m, esim: hit.e === 1 ? 'yes' : hit.e === 2 ? 'some' : 'no', note: hit.n || '' }
    : { kind: 'unknown', imei, tac };
}

const EID_TIP = 'Dial <code>*#06#</code> on the phone: if an <b>EID</b> is listed under the IMEI, it has an eSIM.';
const REGION_TIP = 'Some versions sold in mainland China, Hong Kong and Macao have no eSIM. ' + EID_TIP;

function digitsRow(r) {
  return '<ul class="imei-res__digits">' +
    '<li>TAC <code>' + esc(r.tac) + '</code></li>' +
    '<li>Serial <code>' + esc(r.imei.slice(8, 14)) + '</code></li>' +
    '<li>Check digit <code>' + esc(r.imei.slice(14)) + '</code></li>' +
  '</ul>';
}

const SEARCH_BTN = '<button type="button" class="imei-res__link" data-imei-search>Search by model name</button>';
const GUIDE_LINK = '<a class="imei-res__link" href="/esim/esim-device-os-requirements/">eSIM requirements guide</a>';

function render(r) {
  switch (r.kind) {
    case 'empty':
      return { tone: 'bad', html: '<p class="imei-res__badge imei-res__badge--bad">Enter an IMEI</p>' +
        '<p class="imei-res__text">Type the 15-digit number shown when you dial <code>*#06#</code>.</p>' };
    case 'bad': {
      const why = r.reason === 'chars' ? 'An IMEI contains digits only.'
        : r.reason === 'length' ? 'An IMEI has 15 digits. You entered ' + r.length + '. Check for a missing or extra digit.'
        : 'The last digit does not match the other 14, so one of them is probably mistyped.';
      return { tone: 'bad', html: '<p class="imei-res__badge imei-res__badge--bad">Not a valid IMEI</p>' +
        '<p class="imei-res__text">' + why + '</p>' };
    }
    case 'match': {
      const head = '<p class="imei-res__model">' + esc(r.brand + ' ' + r.model) + '</p>';
      const said = 'This IMEI matches the ' + esc(r.model) + '.';
      if (r.esim === 'yes') return { tone: 'yes', html: '<p class="imei-res__badge imei-res__badge--yes">&#10003; eSIM supported</p>' + head +
        '<p class="imei-res__text">' + said + ' It supports eSIM.</p>' +
        '<p class="imei-res__text">' + REGION_TIP + ' A carrier-locked phone may also refuse another carrier\u2019s eSIM.</p>' +
        digitsRow(r) + '<div class="imei-res__actions">' + GUIDE_LINK + '</div>' };
      if (r.esim === 'some') return { tone: 'info', html: '<p class="imei-res__badge imei-res__badge--info">eSIM depends on the version</p>' + head +
        '<p class="imei-res__text">' + said + ' ' + esc(r.note) + '</p>' +
        '<p class="imei-res__text">' + EID_TIP + '</p>' + digitsRow(r) };
      return { tone: 'no', html: '<p class="imei-res__badge imei-res__badge--no">No eSIM on this phone</p>' + head +
        '<p class="imei-res__text">' + said + ' ' + esc(r.note || 'This model takes a physical SIM only.') + '</p>' + digitsRow(r) };
    }
    default:
      return { tone: 'info', html: '<p class="imei-res__badge imei-res__badge--info">Valid IMEI</p>' +
        '<p class="imei-res__model">Model not in our IMEI list yet</p>' +
        '<p class="imei-res__text">The number is valid, but we can’t name the model from its first 8 digits. Search for your model by name instead, or check the phone itself.</p>' +
        '<p class="imei-res__text">' + EID_TIP + '</p>' +
        digitsRow(r) + '<div class="imei-res__actions">' + SEARCH_BTN + '</div>' };
  }
}

function init() {
  const form = document.getElementById('imei-form');
  const input = document.getElementById('imei-input');
  const out = document.getElementById('imei-result');
  if (!form || !input || !out) return;

  input.addEventListener('focus', loadTable, { once: true });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { tone, html } = render(checkImei(input.value, await loadTable()));
    out.dataset.tone = tone;
    out.innerHTML = html;
    out.hidden = false;
  });

  // Keep only digits and group them the way *#06# shows them: 2-6-6-1.
  input.addEventListener('input', () => {
    const d = input.value.replace(/\D/g, '').slice(0, 16);
    const parts = [d.slice(0, 2), d.slice(2, 8), d.slice(8, 14), d.slice(14)].filter(Boolean);
    input.value = parts.join(' ');
  });

  out.addEventListener('click', (e) => {
    if (!e.target.closest('[data-imei-search]')) return;
    const search = document.getElementById('phone-search');
    if (!search) return;
    search.scrollIntoView({ behavior: 'smooth', block: 'center' });
    search.focus({ preventScroll: true });
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
