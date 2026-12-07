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

// 📷 What the payment-screenshot reader found → what Quick add fills in (or why it shouldn't)
export function spendFromShot(r) {
  if (!r || r.error) return { error: (r && r.error) || "Couldn't read that screenshot." };
  if (r.status === 'failed') return { error: 'This payment failed, so there is nothing to add.' };
  if (r.status === 'received') return { error: 'This is money you received, not a spend.' };
  const amount = Math.round(Number(r.amount) || 0);
  if (amount <= 0) return { error: "Couldn't find the amount in that screenshot." };
  const to = String(r.to || '').trim();
  const note = (String(r.note || '').trim() || (to ? `To ${to}` : '')).slice(0, 80);
  return {
    amount,
    cat: r.cat || 'other',
    note,
    ref: String(r.ref || '').trim() || null,
    warn: r.status === 'pending' ? 'This payment was still pending. Add it only if it went through.' : null,
    from: [to && `To ${to}`, r.date].filter(Boolean).join(' · '),
  };
}

// 🌙 Nightly "Spent anything tonight?" notification: which button was tapped → what to do
export const SPEND_CHECK_AMOUNTS = [100, 200, 500];
export function spendFromAction(actionId) {
  const m = /^spend_(\d+)$/.exec(String(actionId || ''));
  if (m) return { amount: Number(m[1]), cat: 'other', note: 'Night out' };
  return { open: true, cat: null, note: '' }; // "Other…" or a tap on the notification itself → Quick add
}

// 📷 → group expense: our spend categories → the Add expense categories
const GROUP_CAT = { cab: 'travel', parking: 'travel', snacks: 'food', drinks: 'drinks', entry: 'tickets', smoke: 'other', gift: 'other', other: 'other' };
export const groupCatFrom = (cat) => GROUP_CAT[cat] || 'other';

// 🧠 Smart categories: remember what you pick for each place you pay (pure helpers; storage in payeeMemory.js)
export const payeeKey = (to) =>
  String(to || '')
    .toLowerCase()
    .replace(/\b(pvt|private|ltd|limited|llp|inc|india|systems|technologies|services|store|shop)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 40);
export function rememberIn(map, to, cat, max = 200) {
  const k = payeeKey(to);
  if (!k || !cat) return map;
  const next = { ...map };
  delete next[k];
  next[k] = cat; // newest last
  const keys = Object.keys(next);
  for (const old of keys.slice(0, Math.max(0, keys.length - max))) delete next[old];
  return next;
}
export const recallIn = (map, to) => (map || {})[payeeKey(to)] || null;
