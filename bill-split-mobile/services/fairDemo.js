import { computeSplit } from './splitEngine.js';

// ⚖️ The sample bill on the first-open demo (screens/FairSplitDemo.js). Tested in tests/split.test.js
export const DEMO = {
  people: ['Asha', 'Ben', 'Chris', 'Dev'],
  items: [
    { name: '🍕 Pizza (shared)', price: 720, qty: 1 },
    { name: '🍹 Mocktail', price: 180, qty: 1 },
    { name: '🍸 Cocktails', price: 1350, qty: 3 },
  ],
  claims: [['Asha', 'Ben', 'Chris', 'Dev'], ['Asha'], ['Ben', 'Chris', 'Dev']],
  bill: { tax: 112.5 }, // 5% GST
};

export function demoNumbers() {
  const r = computeSplit(DEMO);
  const equal = Math.round(r.sum / DEMO.people.length);
  return { total: r.sum, equal, fair: r.finalOf, saves: equal - r.finalOf.Asha };
}
