import test from 'node:test';
import assert from 'node:assert/strict';
import { demoMessages } from '../src/demo.js';
import { initialState } from '../src/store.js';
import { reviewRows, recordReview, setRule } from '../src/review.js';

const samples = demoMessages();
const address = 'shop@example.org';
const offer = { ...samples[0], sender: 'Shop <Shop@example.org>' };
const next = { ...offer, id: 'next' };
const review = (state, row, mode = 'live') => reviewRows(state, mode, [row])[0];

test('an opt-in category rule overrides a sender preference but leaves other categories alone', () => {
  const state = initialState();
  state.preferences.live = { [address]: 'keep' };
  recordReview(state, 'live', offer, 'promotional', 'filter');
  assert.equal(review(state, next).decision, 'keep');
  recordReview(state, 'live', offer, 'promotional', 'filter', true);
  assert.equal(review(state, next).decision, 'filter');
  assert.match(review(state, next).reason, /promotional rule/);
  assert.equal(review(state, { ...samples[6], sender: offer.sender }).decision, 'keep');
  assert.equal(review(state, { ...next, sender: 'Shop <other@example.org>' }).decision, null);
  assert.equal(review(state, next, 'demo').decision, null);
});

test('upgrading, editing and removing a rule preserve one-off reviews', () => {
  const state = initialState();
  delete state.rules; // storage from v0.4
  assert.equal(review(state, next).decision, null);
  recordReview(state, 'live', offer, 'promotional', 'filter', true);
  setRule(state, 'live', address, 'promotional', 'keep');
  assert.equal(state.rules.live.length, 1);
  assert.equal(review(state, offer).decision, 'filter');
  assert.equal(review(state, next).decision, 'keep');
  setRule(state, 'live', address, 'promotional', null);
  assert.equal(review(state, next).decision, null);
  assert.equal(review(state, offer).decision, 'filter');
});

test('mixed English and Malay order subjects take precedence over a promotional snippet', () => {
  const state = initialState();
  state.preferences.live = { [address]: 'filter' };
  recordReview(state, 'live', offer, 'promotional', 'filter', true);
  for (const subject of ['Your order has shipped', 'Payment receipt', 'Your receipt from Shop',
    'Order #1234 confirmed', 'Your order is on its way', 'Pesanan anda telah dihantar', 'Resit pembayaran']) {
    const result = review(state, { ...next, subject, snippet: samples[4].snippet });
    assert.equal(result.modelCategory, 'promotional', subject);
    assert.equal(result.category, 'transactional', subject);
    assert.deepEqual(result.evidence, []);
    assert.equal(result.decision, null);
    assert.equal(result.suggested, 'keep');
  }
  assert.equal(review(state, { ...next, subject:'Free shipping on your order this weekend' }).decision, 'filter');
});

test('security, spam and unfamiliar mail stay in review despite a keep rule', () => {
  const state = initialState();
  state.preferences.live = { [address]: 'keep' };
  recordReview(state, 'live', offer, 'promotional', 'keep', true);
  for (const row of [{ ...next, subject: 'Your verification code' }, { ...next, subject: 'Kod pengesahan' },
    { ...samples[2], sender: offer.sender }, { ...next, subject: 'xyzzy', snippet: '' }]) {
    const result = review(state, row);
    assert.equal(result.suggested, 'review');
    assert.equal(result.decision, null);
  }
});

test('rules use the trailing address and reject name-only senders or protected reviews atomically', () => {
  const state = initialState();
  const remember = row => recordReview(state, 'live', row, 'promotional', 'filter', true);
  for (const row of [{ ...offer, sender: 'Shop' }, { ...offer, hasAddress: false },
    { ...offer, subject: 'Payment receipt' }, samples[2]]) {
    assert.throws(() => remember(row));
  }
  assert.throws(() => recordReview(state, 'live', offer, 'important', 'filter', true));
  assert.deepEqual(state, initialState());
  remember(offer);
  assert.equal(review(state, { ...next, sender: 'shop@example.org <different@example.org>' }).decision, null);
  assert.equal(review(state, { ...next, hasAddress: false }).decision, null);
});
