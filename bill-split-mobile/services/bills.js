import { kindOf } from './kinds';
import { savedPayment } from './settle';
import { supabase } from './supabaseClient';
import { track } from './track';

// A bill's "fingerprint": restaurant + bill number + date + total.
// Same fingerprint twice = probably the same bill scanned again.
export function makeFingerprint(bill) {
  if (!bill || (!bill.restaurant && !bill.bill_no)) return null;
  const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return [clean(bill.restaurant), clean(bill.bill_no), clean(bill.date), Math.round(bill.total || 0)].join('|');
}

export async function findDuplicate(bill) {
  const fp = makeFingerprint(bill);
  if (!fp) return null;
  const { data } = await supabase
    .from('bills')
    .select('id, title, created_at')
    .eq('fingerprint', fp)
    .limit(1);
  return data && data.length ? data[0] : null;
}

// payers: one object per item, e.g. { Shajaaz: 'Shafil' } = Shafil pays for Shajaaz's part of this item
// nonDrinkers: names of people marked "Not drinking"
export async function saveBill({ bill, items, people, claims, payers, nonDrinkers, amounts, createdAt, paidAt, paidMode, paid, partyId }) {
  track('upload', 'saved a bill');
  // 1. The bill itself
  const { data: saved, error: e1 } = await supabase
    .from('bills')
    .insert({
      title: bill.restaurant || 'Night out',
      restaurant: bill.restaurant || null,
      bill_no: bill.bill_no || null,
      bill_date: bill.date || null,
      total: bill.total || 0,
      tax: bill.tax || 0,
      service_charge: bill.service_charge || 0,
      discount: bill.discount || 0,
      tip: bill.tip || 0, // 💁 included in total
      fingerprint: makeFingerprint({ ...bill, total: (Number(bill.total) || 0) - (Number(bill.tip) || 0) }), // printed total, so tipped bills still match
      authenticity: bill.check || null,
      status: 'split',
      paid_mode: paidMode || 'me', // 💳 who paid the restaurant
      ...(partyId ? { party_id: partyId } : {}), // 🌙 split from Night Mode → shows in that plan's "Bill so far"
      ...(createdAt ? { created_at: createdAt } : {}),
    })
    .select()
    .single();
  if (e1) throw e1;

  // 2. The items (with their type: alcohol / soft / food, and a short description)
  const { data: savedItems, error: e2 } = await supabase
    .from('bill_items')
    .insert(items.map((it) => ({
      bill_id: saved.id, name: it.name, price: it.price, quantity: it.qty, kind: kindOf(it),
      about: it.about || null, round: Math.max(1, Math.min(20, Number(it.round) || 1)),
    })))
    .select();
  if (e2) throw e2;

  // 3. The people, what each owes, and who's not drinking
  const dry = nonDrinkers || [];
  const { data: savedPeople, error: e3 } = await supabase
    .from('bill_participants')
    .insert(people.map((name) => ({
      bill_id: saved.id, name, amount_due: amounts[name] || 0, not_drinking: dry.includes(name),
      paid_amount: (paid && paid[name]) || 0,
      paid_at: (paidAt && paidAt[name]) || null,
    })))
    .select();
  if (e3) throw e3;

  // 4. Who had what, and who's paying for it
  const idOf = Object.fromEntries(savedPeople.map((p) => [p.name, p.id]));
  const rows = [];
  items.forEach((_, i) => {
    const list = claims[i] || [];
    [...new Set(list)].forEach((name) => {
      const payer = payers && payers[i] && payers[i][name];
      rows.push({
        item_id: savedItems[i].id,
        participant_id: idOf[name],
        paid_by: payer && idOf[payer] ? idOf[payer] : null,
        units: list.filter((n) => n === name).length, // 🍺 how many they had
      });
    });
  });
  if (rows.length) {
    const { error: e4 } = await supabase.from('item_claims').insert(rows);
    if (e4) throw e4;
  }

  return saved;
}

// Edit: save a clean new copy (keeping the original date, paid ticks and share link), then remove the old one
export async function updateBill(oldId, payload) {
  const { data: old, error: e0 } = await supabase
    .from('bills')
    .select('created_at, share_token, note, bill_participants(name, paid_at)')
    .eq('id', oldId)
    .single();
  if (e0) throw e0;

  // Keep "paid" ticks for people who are still on the bill
  const paidAt = Object.fromEntries(
    (old.bill_participants || []).filter((p) => p.paid_at).map((p) => [p.name, p.paid_at])
  );

  const saved = await saveBill({ ...payload, createdAt: old.created_at, paidAt });
  await deleteBill(oldId);

  // Keep the same share link (so links already sent still work) and the note
  const { error: e5 } = await supabase
    .from('bills')
    .update({ share_token: old.share_token, note: old.note || null })
    .eq('id', saved.id);
  if (e5) throw e5;

  return saved;
}

// Turn a saved bill back into the shapes the screens use
export function billToFlow(saved) {
  const items = (saved.bill_items || []).map((it) => ({
    name: it.name,
    qty: it.quantity || 1,
    price: Number(it.price) || 0,
    ...(it.kind ? { kind: it.kind } : {}),
    ...(it.about ? { about: it.about } : {}),
    ...(it.round > 1 ? { round: it.round } : {}),
  }));

  const bill = {
    restaurant: saved.restaurant || '',
    bill_no: saved.bill_no || '',
    date: saved.bill_date || '',
    total: (Number(saved.total) || 0) - (Number(saved.tip) || 0), // the printed bill; the tip comes back separately
    tip: Number(saved.tip) || 0,
    tax: Number(saved.tax) || 0,
    service_charge: Number(saved.service_charge) || 0,
    discount: Number(saved.discount) || 0,
  };

  const participants = saved.bill_participants || [];
  const people = participants.map((p) => p.name);
  const nonDrinkers = participants.filter((p) => p.not_drinking).map((p) => p.name);
  const nameOf = Object.fromEntries(participants.map((p) => [p.id, p.name]));

  const claims = (saved.bill_items || []).map((it) =>
    (it.item_claims || []).flatMap((c) => (nameOf[c.participant_id] ? Array(c.units || 1).fill(nameOf[c.participant_id]) : []))
  );

  const payers = (saved.bill_items || []).map((it) => {
    const map = {};
    (it.item_claims || []).forEach((c) => {
      if (c.paid_by && c.paid_by !== c.participant_id && nameOf[c.paid_by]) {
        map[nameOf[c.participant_id]] = nameOf[c.paid_by];
      }
    });
    return map;
  });

  const payment = savedPayment(saved, participants);

  return { items, bill, people, nonDrinkers, claims, payers, payment };
}

export async function listBills() {
  const { data, error } = await supabase
    .from('bills')
    .select('id, title, total, bill_date, created_at, status, party_id, bill_participants(name, amount_due, paid_amount, paid_at), paid_mode')
    .eq('kind', 'scan') // ✍️ Manual Split expenses live in their group, not in this list
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getBill(id) {
  const { data, error } = await supabase
    .from('bills')
    .select('*, bill_items(id, name, price, quantity, kind, about, round, item_claims(participant_id, paid_by, units)), bill_participants(id, name, amount_due, paid_amount, not_drinking, paid_at, paid_claimed_at, tip_amount, joined_by_link)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBill(id) {
  const { error } = await supabase.from('bills').delete().eq('id', id);
  if (error) throw error;
}

// Settle up: tick (or untick) that someone has paid you
export async function setPaid(participantId, paid) {
  const { error } = await supabase
    .from('bill_participants')
    .update({ paid_at: paid ? new Date().toISOString() : null })
    .eq('id', participantId);
  if (error) throw error;
}

// Save a short note on a bill (e.g. "Arun's birthday 🎂")
export async function setNote(id, note) {
  const { error } = await supabase
    .from('bills')
    .update({ note: note.trim() || null })
    .eq('id', id);
  if (error) throw error;
}

// Archive (or un-archive) a bill: it leaves the home list but stays as a record
export async function archiveBill(id, archived) {
  const { error } = await supabase
    .from('bills')
    .update({ status: archived ? 'archived' : 'split' })
    .eq('id', id);
  if (error) throw error;
}

// Recent friends: names from your latest bills, newest first (for quick-add on People)
export async function recentFriends(limit = 12) {
  const { data, error } = await supabase
    .from('bills')
    .select('created_at, bill_participants(name)')
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;

  const seen = new Set();
  const names = [];
  (data || []).forEach((b) =>
    (b.bill_participants || []).forEach((p) => {
      const key = p.name.trim().toLowerCase();
      if (p.name !== 'Me' && !seen.has(key)) {
        seen.add(key);
        names.push(p.name);
      }
    })
  );
  return names.slice(0, limit);
}

// 💳 A "not paid yet" bill got paid: mark who paid the restaurant
export async function setPayer(billId, participants, name, total) {
  const payer = participants.find((p) => p.name === name);
  if (!payer) throw new Error('Pick who paid');
  const { error: e1 } = await supabase.from('bills').update({ paid_mode: name === 'Me' ? 'me' : 'friend' }).eq('id', billId);
  if (e1) throw e1;
  const { error: e2 } = await supabase.from('bill_participants').update({ paid_amount: 0 }).eq('bill_id', billId);
  if (e2) throw e2;
  const { error: e3 } = await supabase.from('bill_participants').update({ paid_amount: Math.round(Number(total) || 0) }).eq('id', payer.id);
  if (e3) throw e3;
}

// 🙋 What friends tagged themselves on the share link (waiting for you to review)
export async function getSelfClaims(billId) {
  const { data, error } = await supabase
    .from('bill_self_claims')
    .select('participant_id, item_id, units')
    .eq('bill_id', billId)
    .eq('status', 'new');
  if (error) throw error;
  return data || [];
}

export async function dismissSelfClaims(billId) {
  const { error } = await supabase.from('bill_self_claims').update({ status: 'dismissed' }).eq('bill_id', billId);
  if (error) throw error;
}

// Put friends' own picks into the bill (each friend who tagged replaces their own items)
export function applySelfClaims(flow, saved, picks) {
  const nameOf = Object.fromEntries((saved.bill_participants || []).map((p) => [p.id, p.name]));
  const idx = Object.fromEntries((saved.bill_items || []).map((it, i) => [it.id, i]));
  const who = [...new Set(picks.map((p) => nameOf[p.participant_id]).filter(Boolean))];
  const claims = flow.claims.map((list) => list.filter((n) => !who.includes(n)));
  picks.forEach((p) => {
    const i = idx[p.item_id];
    const name = nameOf[p.participant_id];
    if (i == null || !name || !p.units) return;
    claims[i] = [...claims[i], ...Array(p.units).fill(name)];
  });
  return { ...flow, claims };
}

// 💰 My Money habits: bills with items and who claimed them (my bills only, thanks to RLS)
export async function listBillsDetailed() {
  const { data, error } = await supabase
    .from('bills')
    .select('id, title, bill_date, created_at, bill_items(name, price, kind, item_claims(participant_id, units)), bill_participants(id, name, amount_due)')
    .eq('kind', 'scan')
    .order('created_at', { ascending: false })
    .limit(400);
  if (error) throw error;
  return data || [];
}

// 🌙 Night Mode "Bill so far": bills split for this plan
export async function billsForParty(partyId) {
  const { data, error } = await supabase
    .from('bills')
    .select('id, total, created_at, restaurant, title, paid_mode, share_token, bill_participants(id, name, amount_due, paid_amount, paid_at)')
    .eq('party_id', partyId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// 📤 Phone numbers for the people on a bill (from the plan's guest list, matched by name)
export async function getBillPhones(partyId) {
  if (!partyId) return {};
  const { data, error } = await supabase.from('party_members').select('name, phone').eq('party_id', partyId);
  if (error) return {};
  const out = {};
  for (const m of data || []) if (m.phone && m.name) out[m.name.trim().toLowerCase()] = m.phone;
  return out;
}

// 🔒 Bills sent: amounts are locked until you unlock (then resend)
export async function setBillsSent(billId, sent) {
  const sent_at = sent ? new Date().toISOString() : null;
  const { error } = await supabase.from('bills').update({ sent_at }).eq('id', billId);
  if (error) throw error;
  return sent_at;
}

// 📤 Save the amount sent to a friend, so their private pay page shows exactly what the message said
export async function setSentAmount(participantId, amount) {
  const { error } = await supabase.from('bill_participants').update({ sent_amount: amount }).eq('id', participantId);
  if (error) throw error;
}

// 👀 Friends asking to see the full bill (from the table QR page). Only the leader (bill owner) can answer.
export async function listViewRequests(billId) {
  const { data, error } = await supabase.rpc('bill_view_requests_for', { p_bill: billId });
  if (error) throw error;
  return data || [];
}
export async function answerViewRequest(requestId, ok) {
  const { error } = await supabase.rpc('bill_answer_view', { p_request: requestId, p_ok: !!ok });
  if (error) throw error;
}
