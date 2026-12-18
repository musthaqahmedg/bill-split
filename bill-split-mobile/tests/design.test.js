// 🎨 One look everywhere (18 Dec): every text size must come from the approved scale in services/theme.js (T).
// Sizes 44+ are only for big emojis and poster words. Fails if someone adds an odd size like 14 or 17. Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SCALE = [11, 13, 15, 16, 18, 22, 28, 40];
const files = [...readdirSync('screens').map((f) => join('screens', f)), ...readdirSync('components').map((f) => join('components', f)), 'App.tsx']
  .filter((f) => /\.(js|tsx)$/.test(f));

test('every fontSize is on the approved scale', () => {
  const hits = [];
  for (const f of files) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/fontSize:\s*(\d+(?:\.\d+)?)/g)) {
        const n = Number(m[1]);
        if (n < 44 && !SCALE.includes(n)) hits.push(`${f}:${i + 1} (${n})`);
      }
    });
  }
  assert.deepEqual(hits, []);
});
