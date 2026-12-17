// 👯 Squad · 🪩 Night Mode · 👤 Me with the design's sample data (#squad / #night / #me)
import { createRoot } from 'react-dom/client';
import SquadScreen from '../../screens/SquadScreen';
import NightTabScreen from '../../screens/NightTabScreen';
import MeScreen from '../../screens/MeScreen';
const inH = (h) => new Date(Date.now() + h * 36e5).toISOString().slice(0, 10);
window.__home = {
  name: 'Gauthamnath', streak: 3, budgets: { tonight: 1753 },
  parties: [{
    id: 'p1', kind: 'house', title: 'House Party', party_date: inH(0), share_token: 't',
    stops: [{ name: 'Cafe Zoe', time: '8 PM', booked: true }, { name: 'Neon Rooftop', time: '10 PM' }],
    party_members: [
      { id: 'm0', name: 'Me', rsvp: 'in' },
      { id: 'm1', name: 'Rohan', rsvp: 'in', live_status: 'omw', note: 'Bringing the speaker' },
      { id: 'm2', name: 'Anu', rsvp: 'late', note: 'Running late 15 min' },
      { id: 'm3', name: 'Sam', rsvp: 'maybe', note: 'Joined round 2 last time' },
      { id: 'm4', name: 'Kiran' },
    ],
  }],
};
const which = location.hash.slice(1) || 'squad';
const El = which === 'night' ? <NightTabScreen onStart={() => {}} onOpen={() => {}} onPlan={() => {}} /> : which === 'me' ? <MeScreen onGo={() => {}} /> : <SquadScreen onOpen={() => {}} onPlan={() => {}} />;
createRoot(document.getElementById('root')).render(El);
