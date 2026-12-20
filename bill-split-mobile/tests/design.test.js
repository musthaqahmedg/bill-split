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

// 🌈 Colours (19 Dec): outside the 12 approved design screens, raw colours must be palette colours from services/theme.js.
import { C, HUES, G } from '../services/theme.js';
const OK = new Set([...Object.values(C), ...HUES, ...Object.values(G).flat(), '#FFF', '#FFFFFF', '#000', '#000000', '#25D366' /* WhatsApp green */].map((h) => h.toUpperCase()));
const DESIGNED = /(IntroStory|Splash|WelcomeScreen|LoginScreen|HomeScreen|DiscoverScreen|SquadScreen|NightMode|MeScreen|TabBar|NightSky|Grad|QRCode)\.js$/;

test('no colours from the old look outside the palette', () => {
  const hits = [];
  for (const f of files.filter((x) => !DESIGNED.test(x) && x !== 'App.tsx')) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/['"](#[0-9A-Fa-f]{3,8})['"]/g)) if (!OK.has(m[1].toUpperCase())) hits.push(`${f}:${i + 1} (${m[1]})`);
    });
  }
  assert.deepEqual(hits, []);
});

// 🔙 Headers (20 Dec): inner pages use the round glass BackDot, not the old "‹ Back" text link.
test('no old "‹ Back" text links outside the approved login screen', () => {
  const hits = files.filter((f) => !/LoginScreen\.js$/.test(f) && /styles\.(back|backLink)\}>‹ Back</.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
