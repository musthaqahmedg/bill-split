import { supabase } from './supabaseClient';

// 💸 Quick-add expenses (private to you)
export async function addExpense({ category, amount, note, partyId, pocketId, ref }) {
  const { error } = await supabase.from('expenses').insert({
    category, amount: Math.round(Number(amount) || 0), note: (note || '').trim().slice(0, 80) || null, party_id: partyId || null, pocket_id: pocketId || null,
    ref: ref || null, // 📷 UPI reference from a payment screenshot: the same payment can't be added twice
  });
  if (error && error.code === '23505') throw new Error('You already added this payment.');
  if (error) throw error;
}
export async function listExpenses() {
  const { data, error } = await supabase.from('expenses').select('id, category, amount, note, spent_at, party_id').neq('category', 'pocket').order('spent_at', { ascending: false }).limit(500);
  if (error) throw error;
  return data || [];
}
export async function removeExpense(id) {
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) throw error;
}
