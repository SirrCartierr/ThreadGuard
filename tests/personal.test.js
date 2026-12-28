import test from 'node:test';
import assert from 'node:assert/strict';
import { trainPersonal } from '../src/personal.js';
import { initialState } from '../src/store.js';
import { reviewRows, recordReview, annotations, setRule } from '../src/review.js';
import { demoMessages } from '../src/demo.js';
import { evaluate } from '../training/personal-eval.js';

const sample = demoMessages();
function trained() {
  const state = initialState();
  for (const i of [0,4]) recordReview(state,'demo',sample[i],'promotional','filter');
  return state;
}
const inspect = (state, row = sample[8]) => reviewRows(state,'demo',[row])[0];

test('two matching unwanted reviews suggest inspection across senders, without a decision',()=>{
  const state = trained();
  const result = inspect(state);
  assert.equal(result.matches,2);
  assert.equal(result.decision,null);
  assert.equal(result.suggested,'review');
  assert.equal(result.alert,false);
  const [item] = annotations(state,'demo',[sample[8]]);
  assert.equal(item.matches,2);
  assert.doesNotMatch(JSON.stringify(item),/shopee|lazada|demo-0|demo-4/i);
});

test('kept example vetoes a match and updated feedback replaces old feedback',()=>{
  const state = trained();
  const row = {...sample[8],id:'third'};
  recordReview(state,'demo',row,'promotional','keep');
  assert.equal(inspect(state).matches,0);
  recordReview(state,'demo',row,'promotional','filter');
  assert.equal(inspect(state).matches,3);
  assert.equal(inspect(state,row).matches,0);
  assert.equal(state.feedback.length,3);
});

test('pausing, workspace separation and legacy storage leave explicit choices intact',()=>{
  const state = trained();
  assert.equal(reviewRows(state,'live',[sample[8]])[0].matches,0);
  state.personalPaused.demo = true;
  assert.equal(inspect(state).matches,0);
  assert.equal(inspect(state,sample[0]).decision,'filter');
  delete state.personalPaused;
  assert.equal(inspect(state).matches,2);
  setRule(state,'demo','news@delivery.example','promotional','keep');
  assert.equal(inspect(state).matches,0);
  assert.equal(inspect(state).decision,'keep');
});

test('a single conversation, a self-match and numeric or link-only overlap cannot vote twice',()=>{
  const state = trained();
  const [a,b] = state.feedback;
  assert.equal(trainPersonal([a,a]).match(sample[8]),0);
  assert.equal(trainPersonal([a,b]).match({...sample[8],id:a.id}),0);
  const text = 'hey 12345 67890 https://store.example/checkout user@example.org';
  assert.equal(trainPersonal([{...a,text},{...b,text}]).unwanted,0);
});

test('receipts and phishing warnings take priority over personal matches',()=>{
  const state = trained();
  const delivery = {...sample[8],subject:'Your order has shipped'};
  const warning = {...sample[8],sender:'name@example.org <other@example.org>'};
  assert.equal(inspect(state,delivery).matches,0);
  assert.equal(inspect(state,delivery).suggested,'keep');
  assert.equal(inspect(state,warning).matches,0);
  assert.ok(inspect(state,warning).warnings.length);
});

test('a changed Gmail preview cannot inherit an old keep decision by thread ID alone',()=>{
  const state = initialState();
  recordReview(state,'live',sample[0],'promotional','keep');
  const changed = {...sample[0],snippet:'An updated snippet'};
  assert.equal(reviewRows(state,'live',[changed])[0].decision,null);
  assert.equal(reviewRows(state,'live',[sample[0]])[0].decision,'keep');
});

test('synthetic English and Malay cases catch repeated campaigns and leave controls alone',()=>{
  assert.deepEqual(evaluate(),Array(4).fill({baseline:'keep',personalised:'review',matches:2,controlMatches:0}));
});
