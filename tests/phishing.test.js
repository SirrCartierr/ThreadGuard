import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeMessage, trainModel } from '../src/model.js';
import { initialState } from '../src/store.js';
import { recordReview, reviewRows, annotations } from '../src/review.js';
import { subscriptionGroups } from '../src/subscriptions.js';
import { demoMessages } from '../src/demo.js';

const model = trainModel();
const receipt = { id:'thread', sender:'Store <info@store.example>', subject:'Payment receipt', snippet:'Your order has shipped.' };
const inspect = changes => analyzeMessage({...receipt,...changes}, model);

test('sensitive requests override receipt subjects without echoing private content', () => {
  for (const snippet of ['Send your bank details.', 'Reply with your OTP 123456', 'Share your passcode',
    'Sila berikan kata laluan anda', 'Hantarkan kod pengesahan anda', 'Kongsi nombor kad kredit anda']) {
    const result = inspect({snippet});
    assert.match(result.warnings.join(), /private code/, snippet);
    assert.equal(result.suggested,'review');
    assert.deepEqual(result.ruleCategories,[]);
    assert.doesNotMatch(result.warnings.join(),/123456/);
  }
});

test('routine notifications and warnings against sharing codes have no phishing label', () => {
  for (const snippet of ['Your verification code is 123456.', 'Never share your password.',
    'We will never ask you to send your bank details.', 'Don’t share your PIN with anyone.',
    'Jangan kongsi kod pengesahan anda.', 'Kami tidak akan meminta anda memberikan kata laluan.',
    'Click here to view your invoice.', 'Your order will arrive within 24 hours.',
    'Track https://tracking.example/path?email=account@example.org']) {
    assert.deepEqual(inspect({snippet}).warnings,[],snippet);
  }
});

test('urgency needs a second signal and can span the subject and snippet', () => {
  assert.equal(inspect({subject:'Account suspended',snippet:'Verify your identity'}).warnings.length,1);
  assert.equal(inspect({subject:'Akaun anda akan disekat',snippet:'Klik pautan ini'}).warnings.length,1);
  assert.deepEqual(inspect({subject:'Account suspended',snippet:'Contact support.'}).warnings,[]);
  assert.equal(inspect({snippet:'Never share your password. Send your PIN.'}).warnings.length,1);
});

test('sender checks distinguish mismatched addresses, missing metadata and invisible formatting', () => {
  const sender = 'help@store.example <info@store.example>';
  assert.match(inspect({sender}).warnings.join(), /display name/);
  assert.deepEqual(inspect({sender,hasAddress:false}).warnings, []);
  assert.deepEqual(inspect({sender:'INFO@store.example <info@store.example>'}).warnings, []);
  assert.match(inspect({sender:'Store\u202e Support <info@store.example>'}).warnings.join(), /invisible/);
  assert.deepEqual(inspect({sender:'نور <info@store.example>'}).warnings, []);
});

test('visible URL user information is flagged without fetching or copying the link', () => {
  const row = {...receipt, snippet:'https://sender.example@destination.example/receipt'};
  const [item] = annotations(initialState(),'live',[row]);
  assert.match(item.warnings.join(),/destination/);
  assert.doesNotMatch(JSON.stringify(item),/sender\.example|destination\.example|https:/);
  assert.deepEqual(inspect({snippet:'Details at https://'}).warnings,[]);
});

test('sender preferences and rules cannot suppress a warning or create an automatic action', () => {
  const state = initialState();
  const offer = demoMessages()[0];
  recordReview(state,'live',offer,'promotional','keep',true);
  state.preferences.live = {'offers@shopee.example':'keep'};
  const row = {...offer,id:'next',sender:'alerts@elsewhere.example <offers@shopee.example>'};
  const [item] = reviewRows(state,'live',[row]);
  assert.equal(item.alert,false);
  assert.equal(item.decision,null);
  assert.equal(item.suggested,'review');
  assert.throws(()=>recordReview(state,'live',row,'promotional','keep',true));
  assert.equal(subscriptionGroups([item])[0].suggestion,'Review possible phishing');
});

test('a review applies only to the exact flagged preview and its warning stays visible', () => {
  const state = initialState();
  const read = row => reviewRows(state,'live',[row])[0];
  recordReview(state,'live',receipt,'transactional','keep');
  const row = {...receipt,snippet:'Send your PIN'};
  assert.equal(read(row).suggested,'review');
  recordReview(state,'live',row,'transactional','keep');
  assert.equal(read(row).decision,'keep');
  assert.ok(read(row).warnings.length);
  assert.equal(read({...row,snippet:'Share your password'}).suggested,'review');
  assert.equal(read({...row,sender:'Other <info@store.example>'}).suggested,'review');
  assert.equal(read({...row,subject:'A new receipt'}).suggested,'review');
  assert.equal(read({...row,receivedAt:Date.now()}).decision,'keep');
  assert.equal(read(receipt).decision,null);
});
