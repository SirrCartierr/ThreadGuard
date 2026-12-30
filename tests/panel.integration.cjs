require('fake-indexeddb/auto');
// Optional DOM integration checks. See README for the test-only dependency.
const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');

async function fixture(t) {
  const url = 'https://mail.google.com/mail/u/0/#inbox';
  const dom = new JSDOM('<body></body>', {url,runScripts:'outside-only'});
  const w = dom.window;
  const rows = (await import('../src/demo.js')).demoMessages();
  const listeners = new Set();
  const roots = new Map();
  const attach = w.Element.prototype.attachShadow;
  w.Element.prototype.attachShadow = function(options) {
    const root = attach.call(this,options);
    roots.set(this,root);
    return root;
  };
  w.Element.prototype.getClientRects = () => [{}];
  for (const [i, mail] of rows.entries()) {
    const node = w.document.createElement('div');
    node.className = i % 2 ? 'zA zE' : 'zA yO';
    node.setAttribute('data-legacy-thread-id', String(i));
    node.innerHTML = '<span email="test@example.org"></span><span class="bog"></span><span class="y2"></span>';
    node.children[0].textContent = mail.sender.split(' <')[0];
    node.children[1].textContent = mail.subject;
    node.children[2].textContent = mail.snippet;
    w.document.body.append(node);
  }
  const source = readFileSync('src/gmail.js','utf8');
  let onMessage;
  let saved = {};
  let decoded, lastRequest;
  const {unseal}=await import('../src/vault.js');
  const sender = {url,tab:{id:21},frameId:0};
  const send = (msg,from=sender) => lastRequest = new Promise(resolve => onMessage(msg,from,resolve));
  w.chrome = global.chrome = {
    storage:{
      local:{get:async()=>structuredClone(saved),set:async data=>{
        saved = structuredClone(data);
        decoded = await unseal(saved['threadguard.v1']);
        for(const listener of listeners) listener({'threadguard.v1':{newValue:saved['threadguard.v1']}},'local');
      }},
      onChanged:{addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn)}
    },
    tabs:{query:async()=>[{url,id:21}]},
    scripting:{executeScript:async injection=>{
      if (injection.files) return [{documentId:'abc',result:w.eval(source)}];
      assert.deepEqual(injection.target.documentIds,['abc']);
      // Recreate Chrome's function serialization instead of retaining module scope.
      const fn = w.eval('(' + injection.func.toString() + ')');
      return [{result:fn(...structuredClone(injection.args))}];
    }},
    runtime:{onMessage:{addListener:fn=>{onMessage=fn}},sendMessage:send}
  };
  t.after(()=>{ w.__tgPanel?.dispose(); w.close(); delete global.chrome; });
  await import('../src/background.js?test='+encodeURIComponent(t.name));
  const scan = () => send({type:'THREADGUARD_SCAN'}, {});
  const result = await scan();
  assert.equal(result.ok,true,result.error);
  assert.equal(result.mounted,true);
  return {w,scan,send,sender,listeners,state:()=>decoded,settle:async()=>{await lastRequest; await new Promise(resolve=>setImmediate(resolve));},
    ui:()=>roots.get(w.document.body.lastElementChild),
    badge:i=>roots.get(w.document.querySelectorAll('.bog')[i].previousSibling)?.querySelector('button')};
}

test('badges, quick filters, preview, decision and cleanup operate on the same scan', async t=>{
  const f = await fixture(t);
  const panel = f.ui();
  const one = s=>panel.querySelector(s);
  assert.ok(one('aside').hidden);
  one('.bar').click();
  assert.equal(panel.querySelectorAll('.message').length,10);
  panel.querySelectorAll('.tab')[2].click();
  assert.equal(panel.querySelectorAll('.message').length,1);
  assert.ok(one('.message').textContent.includes('cash prize'));
  one('.toggle').click();
  assert.equal(f.badge(0).hidden,true);
  one('.toggle').click();
  let opened=0;
  f.w.document.body.addEventListener('click',()=>opened++);
  f.badge(0).click();
  assert.equal(opened,0);
  assert.match(one('h2').textContent,/Midnight/);
  one('select').value='other';
  one('.filter').click();
  await f.settle();
  assert.equal(f.state().feedback[0].category,'other');
  assert.equal(f.state().feedback[0].mode,'live');
  assert.equal(f.badge(0).textContent,'Unwanted');
  one('header .exit').click();
  assert.equal(f.listeners.size,0);
  assert.equal(f.w.document.body.children.length,10);
  assert.equal(f.w.document.querySelector('.zA').children.length,3);
});
test('rescan removes old UI and rejects stale or cross-tab decisions', async t=>{
  const f=await fixture(t);
  const msg={type:'TG_REVIEW',id:f.state().liveMessages[0].id,scanId:f.state().scanId,category:'important',decision:'keep'};
  assert.equal((await f.send(msg,{...f.sender,tab:{id:12}})).ok,false);
  assert.equal((await f.send({...msg,category:'unrecognised'})).ok,false);
  const old=f.ui();
  await f.scan();
  assert.equal(old.host.isConnected,false);
  assert.equal((await f.send(msg)).ok,false);
  assert.equal(f.state().feedback.length,0);
  assert.equal(f.listeners.size,1);
});
test('discard reused rows and unmount on Gmail navigation',async t=>{
  const f=await fixture(t);
  const subject=f.w.document.querySelector('.bog');
  const badge=subject.previousSibling;
  subject.parentElement.setAttribute('data-legacy-thread-id','changed');
  await new Promise(resolve=>setTimeout(resolve,200));
  assert.equal(badge.isConnected,false);
  const host=f.ui().host;
  f.w.dispatchEvent(new f.w.Event('hashchange'));
  assert.equal(host.isConnected,false);
  assert.equal(f.listeners.size,0);
});

test('compatibility check returns only aggregate measurements and preserves existing reviews', async t => {
  const f = await fixture(t);
  const message = f.state().liveMessages[0];
  await f.send({type:'TG_REVIEW',scanId:f.state().scanId,id:message.id,category:'important',decision:'keep'});
  const before = structuredClone(f.state());
  assert.equal(before.history.length,1);
  assert.equal(before.history[0].total,10);
  assert.equal(before.history[0].flagged,1);
  assert.equal(before.history[0].pending,5);
  // jsdom provides no layout engine. The actual geometry check runs in Chrome.
  f.w.Element.prototype.getBoundingClientRect = () => ({left:2,right:80,top:10,bottom:40,width:78,height:30});
  const result = await f.send({type:'TG_CHECK'}, {});
  assert.equal(result.ok,true,result.error);
  assert.deepEqual(result.report,{candidates:10,previews:10,statusKnown:10,badges:10,visible:10,toolbar:true,sidebar:true,filters:true,detail:true,cleaned:true});
  assert.deepEqual(f.state(),before);
  assert.equal(f.w.document.body.children.length,10);
  assert.equal(f.listeners.size,0);
  assert.equal(f.w.__tgRows,undefined);
});

test('the Gmail sidebar can save a scoped rule and reset the checkbox on category changes', async t=>{
  const f = await fixture(t);
  f.badge(0).click();
  const one = selector => f.ui().querySelector(selector);
  assert.equal(one('.remember').hidden, false);
  one('.remember input').click();
  const select = one('select');
  select.value = 'important';
  select.dispatchEvent(new f.w.Event('change'));
  assert.equal(one('.remember').hidden, true);
  assert.equal(one('.remember input').checked, false);
  select.value = 'promotional';
  select.dispatchEvent(new f.w.Event('change'));
  one('.remember input').click();
  one('.filter').click();
  await f.settle();
  assert.deepEqual(f.state().rules.live, [{sender:'test@example.org',category:'promotional',decision:'filter'}]);
  assert.equal(f.badge(4).textContent, 'Unwanted');
  assert.equal(f.badge(5).textContent, 'Transactional');
  f.badge(2).click();
  assert.equal(one('.remember').hidden, true);
});

test('a non-spam sender mismatch appears in Alerts and stays visible after a one-off review', async t=>{
  const f = await fixture(t);
  const name = f.w.document.querySelector('.zA span[email]');
  name.setAttribute('name','team@different.example');
  await f.scan();
  assert.equal(f.badge(0).textContent,'Phishing risk');
  const one = selector => f.ui().querySelector(selector);
  one('.bar').click();
  f.ui().querySelectorAll('.tab')[2].click();
  assert.equal(f.ui().querySelectorAll('.message').length,2);
  one('.message').click();
  assert.match(one('.risk-card').textContent,/different email address/);
  assert.equal(one('.risk-card a'),null);
  assert.equal(one('.remember').hidden,true);
  one('.keep').click();
  await f.settle();
  assert.equal(f.state().feedback[0].decision,'keep');
  assert.equal(f.badge(0).textContent,'Phishing risk');
});

test('personal matches appear in Gmail Alerts with an explanation and no automatic decision', async t=>{
  const f = await fixture(t);
  for (const i of [0,4]) {
    f.badge(i).click();
    f.ui().querySelector('.filter').click();
    await f.settle();
  }
  assert.equal(f.badge(8).textContent,'Personal match');
  f.ui().querySelectorAll('.tab')[2].click();
  const rows = [...f.ui().querySelectorAll('.message')];
  assert.equal(rows.length,2);
  rows.find(el=>el.textContent.includes('Personal match')).click();
  assert.match(f.ui().querySelector('.reason').textContent,/Similar to 2 messages.*Needs review/);
  assert.equal(f.state().feedback.length,2);
});
