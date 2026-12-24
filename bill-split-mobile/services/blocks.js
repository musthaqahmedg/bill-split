import { supabase } from './supabaseClient';
import { track } from './track';

// 🚫 Blocking: hide someone's chat messages, end the friendship and stop new friend requests

export async function blockSender(messageId) {
  track('partyChat', 'blocked someone');
  const { data, error } = await supabase.rpc('block_message_sender', { p_message: messageId });
  if (error) throw error;
  return data; // their name
}

// Member ids in this plan whose messages I hid
export async function blockedMembers(partyId) {
  const { data, error } = await supabase.rpc('my_blocked_members', { p_party: partyId });
  if (error) return [];
  return (data || []).map((r) => (typeof r === 'string' ? r : r.my_blocked_members));
}

export async function myBlocks() {
  const { data, error } = await supabase.from('user_blocks').select('id, blocked_name, created_at').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function unblock(id) {
  track('profile', 'unblocked someone');
  const { error } = await supabase.from('user_blocks').delete().eq('id', id);
  if (error) throw error;
}
