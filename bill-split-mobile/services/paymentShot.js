import * as ImagePicker from 'expo-image-picker';
import { shrink } from './photos';
import { spendFromShot } from './quickSpend';
import { supabase } from './supabaseClient';

// 📷 Pick a GPay / PhonePe / Paytm screenshot → what was paid (used by Quick add and Add expense).
// Returns null if the person cancelled, else spendFromShot(...) → { amount, cat, note, ref, warn, from } or { error }.
export async function pickAndReadPayment(onStart) {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  if (res.canceled || !res.assets || !res.assets[0]) return null;
  if (onStart) onStart();
  const small = await shrink(res.assets[0], 1000);
  const { data, error } = await supabase.functions.invoke('read-payment', { body: { image: small.base64 } });
  if (error) throw error;
  return { ...spendFromShot(data), to: (data && data.to) || '' };
}
