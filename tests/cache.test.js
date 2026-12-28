import test from 'node:test';
import assert from 'node:assert/strict';
import {createReviewCache, reviewRows, recordReview, setRule} from '../src/review.js';
import {applyPreferences} from '../src/subscriptions.js';
import {initialState} from '../src/store.js';
import {demoMessages} from '../src/demo.js';

test('dashboard reuses unchanged results and refreshes every classification input', ()=>{
  const state = initialState();
  const read = createReviewCache();
  let rows = demoMessages();
  let last = read(state,rows);
  function changed() {
    const current = read(state,rows);
    assert.notEqual(current,last);
    assert.deepEqual(current,reviewRows(state,state.mode,rows));
    assert.equal(read(state,rows),current);
    last = current;
  }
  state.history = [];
  assert.equal(read(state,rows),last);
  applyPreferences(state,['offers@shopee.example'],'keep');
  changed();
  setRule(state,'demo','offers@shopee.example','promotional','filter');
  changed();
  recordReview(state,'demo',rows[0],'promotional','keep');
  changed();
  state.personalPaused.demo = true;
  changed();
  rows = rows.slice(1);
  changed();
  state.mode = 'live';
  changed();
});
