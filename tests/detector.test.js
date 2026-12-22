import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyzeMessage, trainModel, spamAlert } from '../src/model.js';
import { SEED_COUNT } from '../src/seeds.js';
import { SPAM_DATA } from '../src/weights.js';
import { vectorize, decodeWeights } from '../src/features.js';
import { initialState } from '../src/store.js';
import { recordReview } from '../src/review.js';
import { demoMessages } from '../src/demo.js';

const model = trainModel();
const demo = demoMessages();

test('the detector matches the published benchmark configuration', () => {
  const metrics = JSON.parse(readFileSync('training/metrics.json'));
  assert.equal(SPAM_DATA.cutoff, metrics.cutoff);
  assert.equal(SPAM_DATA.training, metrics.training);
  assert.equal(SEED_COUNT, metrics.synthetic);
  assert.throws(() => decodeWeights({bytes:'AA=='}), /Incomplete/);
});
test('unfamiliar or empty short text does not trigger the historical spam alert', () => {
  for (const subject of ['', 'hello', 'Ticket confirmed', 'Lunch tomorrow?', 'Confirm your login to your account']) {
    assert.equal(spamAlert(subject), false);
  }
  assert.equal(vectorize('').size, 0);
});
test('alerts stay separate from promotions, receipts and interviews', () => {
  assert.deepEqual(demo.filter(m => analyzeMessage(m,model).alert).map(m=>m.id), ['demo-2']);
  assert.equal(analyzeMessage(demo[0],model).suggested,'review');
});
test('a known sender cannot silence a spam alert but a user can review it', () => {
  const row = demo[2];
  const prefs = {'claim@rewards.example':'keep'};
  const result = analyzeMessage(row,model,prefs);
  assert.ok(result.alert);
  assert.equal(result.suggested,'review');
  const state = initialState();
  recordReview(state,'demo',row,'other','keep');
  const corrected = analyzeMessage(row,model,prefs,state.feedback);
  assert.equal(corrected.category,'other');
  assert.equal(corrected.suggested,'keep');
  assert.ok(corrected.alert);
});
test('Malay previews receive relevant labels and spam is reviewed', () => {
  for (const [subject,category] of [
    ['Jadual semester baharu untuk pelajar kuliah','important'],
    ['Resit bayaran bank anda berjaya','transactional'],
    ['Tawaran promosi penghantaran percuma','promotional'],
    ['Tahniah anda memenangi hadiah wang tunai segera','spam']
  ]) {
    const result = analyzeMessage({subject},model);
    assert.equal(result.category,category);
    if (category === 'spam') assert.equal(result.suggested,'review');
  }
});
test('explanations only cite matched words, never numeric codes', () => {
  const result = analyzeMessage({subject:'Payment receipt number 987654'},model);
  assert.ok(result.evidence.includes('receipt'));
  assert.ok(result.evidence.every(x => /^[a-z]+$/i.test(x)));
});
