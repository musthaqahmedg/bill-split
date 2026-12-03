// ⚡ Add a spend from OUTSIDE the app (iPhone Back Tap / Shortcuts, later Android icon shortcut).
// The link vaybee://spend opens Quick add. With ?amount=250&cat=food&note=chai it saves straight away.
// Pure: no app or database code here (tested in tests/quickSpend.test.js).

// words people may type in a Shortcut → our Quick add categories
const CAT_WORDS = {
  cab: ['cab', 'taxi', 'auto', 'uber', 'ola', 'ride', 'transport', 'travel', 'metro', 'bus'],
  snacks: ['snacks', 'snack', 'food', 'chai', 'tea', 'coffee', 'meal', 'lunch', 'dinner', 'breakfast'],
  entry: ['entry', 'ticket', 'tickets', 'cover', 'event', 'movie'],
  drinks: ['drinks', 'drink', 'beer', 'bar', 'alcohol', 'booze'],
  smoke: ['smoke', 'cigarette', 'cigarettes'],
  gift: ['gift', 'gifts', 'present'],
  parking: ['parking', 'park'],
  other: ['other', 'shopping', 'misc'],
};

export function catFrom(word) {
  const w = String(word || '').trim().toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return null;
  for (const [key, words] of Object.entries(CAT_WORDS)) if (words.includes(w)) return key;
  return 'other';
}

function query(url) {
  const q = String(url).split('?')[1] || '';
  const out = {};
  for (const part of q.split('#')[0].split('&')) {
    if (!part) continue;
    const [k, ...rest] = part.split('=');
    try {
      out[decodeURIComponent(k)] = decodeURIComponent(rest.join('=').replace(/\+/g, ' '));
    } catch (e) {
      out[k] = rest.join('=');
    }
  }
  return out;
}

// null = not a spend link. { amount, cat, note } = save now (amount > 0). { open: true, ... } = open Quick add.
export function parseSpendUrl(url) {
  if (!url || !/(^|[/:])spend(\?|\/?$|\/?\?|#)/i.test(String(url).split('#')[0])) return null;
  const p = query(url);
  const raw = String(p.amount || p.amt || '').replace(/[₹,\s]/g, '').replace(/rs\.?/i, '');
  const amount = Math.round(Number(raw) * 100) / 100;
  const cat = catFrom(p.cat || p.category);
  const note = String(p.note || '').trim().slice(0, 80);
  if (amount > 0 && amount <= 1000000) return { amount, cat: cat || 'other', note };
  return { open: true, cat, note };
}

// tiny hand-off: the link can arrive before the tab bar is on screen, so it waits here until someone listens
let pending = null;
let listener = null;
export function pushSpend(req) {
  if (!req) return;
  if (listener) listener(req);
  else pending = req;
}
export function onSpend(fn) {
  listener = fn;
  if (pending) {
    const p = pending;
    pending = null;
    fn(p);
  }
  return () => {
    if (listener === fn) listener = null;
  };
}
