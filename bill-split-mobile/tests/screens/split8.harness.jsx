// 🧾 Page 8 of the final designs: Split Bills with the same sample (Cafe Zoe, Sam joins in round 2, Nachos unclaimed)
import { createRoot } from 'react-dom/client';
import ItemsScreen from '../../screens/ItemsScreen.js';
const items = [
  { name: 'Margherita pizza', price: 480, qty: 1, kind: 'food', round: 1 },
  { name: 'Cold coffee', price: 180, qty: 1, kind: 'soft', round: 1 },
  { name: 'Mojito', price: 520, qty: 2, kind: 'soft', round: 1 },
  { name: 'Brownie', price: 220, qty: 1, kind: 'food', round: 2 },
  { name: 'Nachos', price: 340, qty: 1, kind: 'food', round: 2 },
];
const people = ['Me', 'Rohan', 'Anu', 'Sam'];
const claims = [['Me', 'Rohan', 'Anu'], ['Me'], ['Rohan', 'Anu'], ['Me', 'Sam'], []];
createRoot(document.getElementById('root')).render(
  <div style={{ height: '100vh', display: 'flex' }}>
    <ItemsScreen items={items} people={people} initialClaims={claims} initialJoinedAt={{ Sam: 2 }} bill={{ restaurant: 'Cafe Zoe', total: 1829 }} onBack={() => {}} onNext={() => {}} />
  </div>
);
