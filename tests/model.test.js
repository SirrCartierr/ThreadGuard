import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { trainModel, classify, analyzeMessage, senderKey } from '../src/model.js';
import { demoMessages } from '../src/demo.js';

const model = trainModel();
const mail = demoMessages();
test('recognises sample categories', () => {
  assert.deepEqual(mail.map(row => analyzeMessage(row, model).category), ['promotional','important','spam','important','promotional','transactional','social','important','promotional','other']);
});
test('unseen text is routed to review', () => {
  const m = analyzeMessage({subject:'quokka zx018221'},model);
  assert.equal(m.category,'other');
  assert.equal(m.suggested,'review');
  assert.equal(m.confidence,0);
});
test('corrections teach the classifier new terms', () => {
  const example = {category:'important', text:'skripsi penyelidikan penyelia'};
  assert.equal(classify(example.text,trainModel([example])).category, 'important');
});
test('a specific review overrides preferences for the sender', () => {
  const key = senderKey(mail[0].sender);
  assert.equal(key,'offers@shopee.example');
  const result = analyzeMessage(mail[0],model,{[key]:'filter'},[{id:mail[0].id,category:'important',decision:'keep'}]);
  assert.equal(result.suggested,'keep');
  assert.equal(result.category,'important');
});
test('similar reviews can suggest a preference without marking new mail unwanted', () => {
  const item = {category:'promotional',sender:senderKey(mail[0].sender),decision:'keep'};
  assert.equal(analyzeMessage(mail[0],model,{},[item,item]).suggested,'keep');
  item.decision='filter';
  assert.equal(analyzeMessage(mail[0],model,{},[item,item]).suggested,'review');
});
test('extracts a bounded, read-only preview from loaded Gmail rows', () => {
  const row = {getClientRects:()=>[{}],getAttribute:()=>null,querySelector:sel=>({
    '.bog':{textContent:' Test subject '},'span[email]':{getAttribute:k=>k==='email'?'name@example.com':'Name'},
    '.y2':{textContent:'— ' + 'v'.repeat(600)}
  })[sel]};
  const script = readFileSync('src/gmail.js','utf8');
  const scan = () => runInNewContext(script, {document:{querySelectorAll:()=>[{getClientRects:()=>[]},row]},getComputedStyle:()=>({visibility:'visible'})}).messages;
  const data = scan();
  assert.equal(data.length,1);
  assert.equal(data[0].subject,'Test subject');
  assert.equal(data[0].sender,'Name <name@example.com>');
  assert.ok(data[0].snippet.length<=400);
  assert.equal(data[0].id,scan()[0].id);
});
test('manifest assets exist and there is no persistent host access', () => {
  const m = JSON.parse(readFileSync('manifest.json'));
  assert.equal(m.host_permissions,undefined);
  assert.ok(m.permissions.includes('activeTab'));
  for (const file of [m.action.default_popup, ...Object.values(m.icons),m.background.service_worker]) assert.ok(existsSync(file),file);
});
test('service worker limits scans to the active Gmail tab and preserves the last scan on error', async () => {
  let handler, saved, injections=0, url='https://example.org/', rows=mail;
  globalThis.chrome = {
    runtime:{onMessage:{addListener:fn=>{handler=fn}}},
    tabs:{query:async options=>{assert.deepEqual(options,{active:true,currentWindow:true});return [{id:15,url}]}},
    scripting:{executeScript:async options=>{assert.equal(options.target.tabId,15);injections++;return [{result:{messages:rows}}]}},
    storage:{local:{get:async()=>structuredClone(saved||{}),set:async data=>{saved=structuredClone(data)}}}
  };
  try {
    await import('../src/background.js');
    const scan = ()=>new Promise(resolve=>handler({type:'THREADGUARD_SCAN'}, {}, resolve));
    assert.equal((await scan()).ok,false);
    assert.equal(injections,0);
    url='https://mail.google.com/mail/u/0/#inbox';
    assert.equal((await scan()).count,10);
    assert.equal(saved['threadguard.v1'].mode,'live');
    rows=[];
    assert.equal((await scan()).ok,false);
    assert.equal(saved['threadguard.v1'].liveMessages.length,10);
    rows=[mail[1],mail[1]];
    assert.equal((await scan()).count,1);
    assert.equal(saved['threadguard.v1'].liveMessages.length,1);
  } finally {delete globalThis.chrome}
});
