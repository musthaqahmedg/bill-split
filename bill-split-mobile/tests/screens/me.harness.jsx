// 👤 Me tab with sample spends: the short version (extra charts folded) and the fold opening
import { createRoot } from 'react-dom/client';
import MyMoneyScreen from '../../screens/MyMoneyScreen';
window.__expenses = [];
const now = new Date();
window.__meExpenses = [
  { id: 'e1', category: 'cab', amount: 250, note: 'Uber ride', spent_at: now.toISOString(), created_at: now.toISOString() },
  { id: 'e2', category: 'snacks', amount: 80, note: 'Chai', spent_at: now.toISOString(), created_at: now.toISOString() },
];
createRoot(document.getElementById('root')).render(
  <MyMoneyScreen onOpenBill={() => {}} onOpenParty={() => {}} onProfile={() => {}} onPockets={() => {}} onTab={() => {}} />
);
