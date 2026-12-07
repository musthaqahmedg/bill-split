// ⚡ Back Tap / Shortcuts spend links. Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catFrom, onSpend, parseSpendUrl, pushSpend } from '../services/quickSpend.js';

test('plain link opens Quick add', () => {
  assert.deepEqual(parseSpendUrl('vaybee://spend'), { open: true, cat: null, note: '' });
  assert.deepEqual(parseSpendUrl('exp://u.expo.dev/abc/--/spend'), { open: true, cat: null, note: '' });
});

test('link with amount saves straight away', () => {
  assert.deepEqual(parseSpendUrl('vaybee://spend?amount=250&cat=food&note=chai%20%26%20puffs'), { amount: 250, cat: 'snacks', note: 'chai & puffs' });
  assert.deepEqual(parseSpendUrl('vaybee://spend?amount=₹1,250.50&cat=Uber'), { amount: 1250.5, cat: 'cab', note: '' });
});

test('bad or missing amount just opens Quick add', () => {
  assert.equal(parseSpendUrl('vaybee://spend?amount=abc').open, true);
  assert.equal(parseSpendUrl('vaybee://spend?amount=0').open, true);
  assert.equal(parseSpendUrl('vaybee://spend?amount=-50').open, true);
});

test('other links are ignored', () => {
  assert.equal(parseSpendUrl('vaybee://party/123'), null);
  assert.equal(parseSpendUrl('vaybee://spending-report'), null);
  assert.equal(parseSpendUrl(''), null);
});

test('category words map to our categories', () => {
  assert.equal(catFrom('Taxi'), 'cab');
  assert.equal(catFrom('beer'), 'drinks');
  assert.equal(catFrom('movie'), 'entry');
  assert.equal(catFrom('random thing'), 'other');
  assert.equal(catFrom(''), null);
});

test('a link that arrives before the app is ready waits, then is handed over once', () => {
  const got = [];
  pushSpend({ open: true });
  const off = onSpend((r) => got.push(r));
  pushSpend({ amount: 10, cat: 'cab', note: '' });
  off();
  pushSpend({ open: true }); // nobody listening → waits
  assert.equal(got.length, 2);
});

import { spendFromShot } from '../services/quickSpend.js';

test('payment screenshot fills Quick add', () => {
  const s = spendFromShot({ amount: 249.5, to: 'Uber India Systems', status: 'success', ref: '634812905517', date: '3 Dec 2026, 1:12 am', cat: 'cab', note: 'Uber ride' });
  assert.deepEqual(s, { amount: 250, cat: 'cab', note: 'Uber ride', ref: '634812905517', warn: null, from: 'To Uber India Systems · 3 Dec 2026, 1:12 am' });
});

test('no note → "To <who was paid>"', () => {
  assert.equal(spendFromShot({ amount: 80, to: 'Ramesh Tea Stall', status: 'success', cat: 'snacks' }).note, 'To Ramesh Tea Stall');
});

test('failed, received or unreadable screenshots are not added', () => {
  assert.match(spendFromShot({ amount: 100, status: 'failed' }).error, /failed/);
  assert.match(spendFromShot({ amount: 100, status: 'received' }).error, /received/);
  assert.match(spendFromShot({ error: "That doesn't look like a payment screenshot." }).error, /payment screenshot/);
  assert.ok(spendFromShot({ amount: 0, status: 'success' }).error);
});

test('pending payment comes with a warning', () => {
  assert.match(spendFromShot({ amount: 300, status: 'pending', to: 'X' }).warn, /pending/);
});

import { SPEND_CHECK_AMOUNTS, spendFromAction } from '../services/quickSpend.js';

test('nightly check buttons: an amount saves, anything else opens Quick add', () => {
  assert.deepEqual(spendFromAction('spend_200'), { amount: 200, cat: 'other', note: 'Night out' });
  assert.equal(spendFromAction('spend_other').open, true);
  assert.equal(spendFromAction('expo.modules.notifications.actions.DEFAULT').open, true);
  assert.deepEqual(SPEND_CHECK_AMOUNTS, [100, 200, 500]);
});

import { groupCatFrom } from '../services/quickSpend.js';

test('screenshot category → group expense category', () => {
  assert.equal(groupCatFrom('cab'), 'travel');
  assert.equal(groupCatFrom('snacks'), 'food');
  assert.equal(groupCatFrom('entry'), 'tickets');
  assert.equal(groupCatFrom('drinks'), 'drinks');
  assert.equal(groupCatFrom('weird'), 'other');
});

import { payeeKey, recallIn, rememberIn } from '../services/quickSpend.js';

test('smart categories: same place, different spellings → same memory', () => {
  assert.equal(payeeKey('Ramesh Tea Stall'), payeeKey('RAMESH TEA STALL '));
  assert.equal(payeeKey('Uber India Systems Pvt Ltd'), payeeKey('Uber'));
  let m = rememberIn({}, 'Ramesh Tea Stall', 'snacks');
  assert.equal(recallIn(m, 'ramesh tea stall'), 'snacks');
  m = rememberIn(m, 'Ramesh Tea Stall', 'drinks'); // you changed your mind → newest wins
  assert.equal(recallIn(m, 'Ramesh Tea Stall'), 'drinks');
  assert.equal(recallIn(m, 'Someone Else'), null);
  assert.deepEqual(rememberIn(m, '', 'cab'), m); // no name → nothing saved
});

test('smart categories keep only the newest places', () => {
  let m = {};
  for (let i = 0; i < 5; i++) m = rememberIn(m, `Shop number ${'abcde'[i]}`, 'other', 3);
  assert.equal(Object.keys(m).length, 3);
  assert.equal(recallIn(m, 'Shop number a'), null);
  assert.equal(recallIn(m, 'Shop number e'), 'other');
});
