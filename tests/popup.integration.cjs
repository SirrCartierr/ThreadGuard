const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');

test('popup locks scans during checks and explains retries and partial results', async t => {
  const {window} = new JSDOM(readFileSync('popup.html','utf8'),{url:'http://localhost/popup.html'});
  let complete;
  const chrome = {runtime:{sendMessage:({type})=>{
    assert.equal(type,'TG_CHECK');
    return new Promise(resolve=>{complete=resolve;});
  }}};
  for (const [key, value] of Object.entries({chrome,document:window.document,localStorage:window.localStorage})) {
    const original = global[key];
    global[key] = value;
    t.after(()=>{global[key]=original;});
  }
  t.after(()=>window.close());
  await import('../src/popup.js');
  const $ = selector=>document.querySelector(selector);
  const report = {candidates:1,previews:1,statusKnown:1,visible:1,badges:1,toolbar:true,sidebar:true,filters:true,detail:true,cleaned:true};
  const checking = $('#check').onclick();
  assert.ok($('#check').disabled && $('#scan').disabled);
  complete({ok:true,attempts:2,report});
  await checking;
  assert.match($('#diagnostic').textContent,/passed · attempt 2/);
  assert.equal($('#diagnostic').dataset.status,'pass');
  const partial = $('#check').onclick();
  complete({ok:true,attempts:3,report:{...report,visible:0}});
  await partial;
  assert.match($('#diagnostic').textContent,/Scroll to a conversation/);
  assert.equal($('#diagnostic').dataset.status,'partial');
  assert.equal($('#scan').disabled,false);
  assert.equal($('#check').textContent,'Test Gmail compatibility');
});
