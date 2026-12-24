// 💬 Page 7 of the final designs: Space chat with the same sample conversation (Sunday Cafe Hangout)
import { createRoot } from 'react-dom/client';
import { Alert } from 'react-native';
import PartyChatScreen from '../../screens/PartyChatScreen';
// Alerts: remember them, and press the red (destructive) button like a person confirming
window.__alerts = [];
Alert.alert = (title, msg, btns) => { window.__alerts.push(title); const b = (btns || []).find((x) => x.style === 'destructive'); if (b && b.onPress) b.onPress(); };
const t = (m) => new Date(Date.UTC(2026, 11, 20, 14, m)).toISOString();
window.__chat = {
  party: { id: 'p1', title: 'Sunday Cafe Hangout', place: 'Cafe Zoe', party_date: 'Sun 8 PM', share_token: 'tok',
    party_members: [{ id: 'm1', name: 'Me' }, { id: 'm2', name: 'Rohan' }, { id: 'm3', name: 'Anu' }, { id: 'm4', name: 'Sam' }] },
  pinned: { status: 'confirmed', place_name: 'Table booked', booking_time: '8:00 PM', guests: 4 },
  messages: [
    { id: 'a', member_id: 'm2', sender_name: 'Rohan', body: 'Cafe Zoe at 8? 🔥', created_at: t(1) },
    { id: 'b', member_id: 'm1', sender_name: 'Me', body: 'Booked ✅ table for 4', created_at: t(2) },
    { id: 'c', kind: 'card', ref: { type: 'booking', id: 'bk1' }, body: 'Cafe Zoe · Sun 8:00 PM · 4 guests', created_at: t(3) },
    { id: 'd', member_id: 'm3', sender_name: 'Anu', body: 'Running late 15 min 😅', created_at: t(4) },
    { id: 'e', kind: 'card', ref: { type: 'bill', id: 'b1' }, body: 'You owe ₹473 · 1 item unclaimed', created_at: t(5) },
  ],
};
createRoot(document.getElementById('root')).render(
  <PartyChatScreen partyId="p1" onBack={() => {}} onOpenBill={(id) => { window.__opened = 'bill:' + id; }} onOpenBooking={() => { window.__opened = 'booking'; }} onOpenTab={(k) => { window.__opened = 'tab:' + k; }} />
);
