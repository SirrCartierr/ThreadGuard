import test from 'node:test';
import assert from 'node:assert/strict';
import { weekDays, totals, recordSnapshot, weekView } from '../src/insights.js';
import { initialState } from '../src/store.js';

const start = new Date(2026,11,30,22).getTime();
const message = {id:'private',subject:'Private subject',sender:'hidden@example.org',
  category:'promotional',suggested:'review',warnings:['warning'],alert:true};
const live = () => ({...initialState(),mode:'live',lastScan:start});

test('counters deduplicate overlapping flags and retain no message details',()=>{
  const state = live();
  recordSnapshot(state,[message]);
  assert.deepEqual(state.history,[{day:'2026-12-30',total:1,flagged:1,pending:1,promotions:1}]);
  assert.equal(totals([{...message,warnings:[],alert:false,matches:2}]).flagged,1);
});
test('the latest scan replaces the same day, missing dates stay empty and old entries expire',()=>{
  const state = live();
  recordSnapshot(state,[message,message]);
  state.lastScan += 60000;
  recordSnapshot(state,[message]);
  assert.equal(state.history.length,1);
  assert.equal(state.history[0].total,1);
  state.lastScan = new Date(2027,0,1,1).getTime();
  recordSnapshot(state,[message]);
  const days = weekView(state,[],state.lastScan);
  assert.equal(days.length,7);
  assert.equal(days[4].day,'2026-12-30');
  assert.equal(days[5].total,undefined);
  assert.equal(days[6].total,1);
  state.lastScan = new Date(2027,0,6,1).getTime();
  assert.equal(weekView(state,[],state.lastScan).filter(d=>d.total).length,1);
  recordSnapshot(state,[message]);
  assert.deepEqual(state.history.map(d=>d.day),['2027-01-01','2027-01-06']);
  assert.equal(new Set(weekDays(new Date(2026,2,11)).map(d=>d.day)).size,7);
});
test('demo, empty scans, paused summaries and older installations are isolated',()=>{
  const state = live();
  delete state.history;
  assert.ok(weekView(state,[],start).every(d=>!d.total));
  recordSnapshot(state,[]);
  assert.equal(state.history,undefined);
  state.insightsOff = true;
  recordSnapshot(state,[message]);
  assert.equal(state.history,undefined);
  state.insightsOff = false;
  recordSnapshot(state,[message]);
  state.mode = 'demo';
  recordSnapshot(state,[message,message]);
  assert.equal(state.history[0].total,1);
  assert.equal(weekView(state,[],start)[6].total,0);
});
