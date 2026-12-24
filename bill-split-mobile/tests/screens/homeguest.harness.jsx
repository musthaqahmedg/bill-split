// 👤 Home as a guest (no name yet); 🌙 Home (Tonight) with the sample data from the final design (page 6)
import { createRoot } from 'react-dom/client';
import HomeScreen from '../../screens/HomeScreen';
const inH = (h) => new Date(Date.now() + h * 36e5).toISOString();
const ppl = (n) => Array.from({ length: n }, (_, i) => ({ name: i ? 'F' + i : 'Me', rsvp: 'in' }));
window.__home = {
  name: '', streak: 0, budgets: { tonight: 1753 },
  parties: [
    { id: 'p2', kind: 'house', title: "Gautham's House Party", starts_at: inH(2), party_members: ppl(6) },
    { id: 'p3', kind: 'night', title: 'Rooftop night', starts_at: inH(30), party_members: ppl(2) },
  ],
  unread: { p2: 5 },
};
createRoot(document.getElementById('root')).render(
  <HomeScreen onNotifications={() => {}} onProfile={() => {}} onMoney={() => {}} onRooms={() => {}} onOpenPlan={() => {}} onPlan={() => {}} onPullUp={() => {}} onBills={() => {}} onBookTable={() => {}} />
);
