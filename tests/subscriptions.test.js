import test from 'node:test';
import assert from 'node:assert/strict';
import { subscriptionGroups, applyPreferences } from '../src/subscriptions.js';
import { initialState } from '../src/store.js';
import { reviewRows } from '../src/review.js';
import { demoMessages } from '../src/demo.js';

const list = {sender:'Store <shop@example.org>', category:'promotional',subject:'Weekly deals',unread:true};
test('counts repeated mailings without counting receipts from the same sender',()=>{
  const [group] = subscriptionGroups([list,list,{...list,category:'transactional',snippet:'Unsubscribe'}]);
  assert.equal(group.count,2);
  assert.equal(group.unread,2);
  assert.equal(group.suggestion,'Consider unsubscribing');
});
test('missing read status and spam signals change recommendations',()=>{
  assert.equal(subscriptionGroups([list,{...list,unread:null}])[0].suggestion,'Recurring sender');
  assert.equal(subscriptionGroups([list,{...list,alert:true}])[0].suggestion,'Review spam alert');
});
test('batch preferences are reversible, local and preserve transactional mail',()=>{
  const state = initialState();
  const mail = demoMessages();
  const keys = ['offers@shopee.example','deals@lazada.example'];
  applyPreferences(state,keys,'filter');
  const rows = [mail[0],mail[4],{...mail[5],sender:mail[0].sender}];
  assert.deepEqual(reviewRows(state,'demo',rows).map(r=>r.decision),['filter','filter',null]);
  assert.deepEqual(reviewRows(state,'live',rows).map(r=>r.decision),[null,null,null]);
  applyPreferences(state,keys,'');
  assert.deepEqual(state.preferences.demo,{});
});
