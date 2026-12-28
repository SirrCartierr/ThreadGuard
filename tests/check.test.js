import test from 'node:test';
import assert from 'node:assert/strict';

async function worker(t, {extract, mount, changeTab} = {}) {
  let handle;
  const tab = {id:9,url:'https://mail.google.com/mail/u/0/#inbox'};
  const row = {id:'one',sender:'hello@example.org',subject:'Weekly newsletter',snippet:'Offers',unread:true};
  const calls = {queries:0, reads:0, panels:0, writes:0};
  const ok = {badges:1,visible:1,toolbar:true,sidebar:true,filters:true,detail:true,cleaned:true};
  globalThis.chrome = {
    runtime:{onMessage:{addListener:fn=>{ handle = fn; }}},
    tabs:{query:async()=>[++calls.queries > 1 && changeTab ? {...tab,...changeTab} : tab]},
    storage:{local:{get:async()=>({}),set:async()=>{ calls.writes++; }}},
    scripting:{executeScript:async injection=>{
      if (injection.files) {
        calls.reads++;
        const messages = extract ? extract(calls.reads, row) : [row];
        return [{documentId:'doc', result:{messages,candidates:messages.length}}];
      }
      assert.deepEqual(injection.target,{tabId:tab.id,documentIds:['doc']});
      calls.panels++;
      return [{result:mount ? mount(calls.panels,ok) : ok}];
    }}
  };
  t.after(()=>{delete globalThis.chrome;});
  await import('../src/background.js?'+encodeURIComponent(t.name));
  const send = (type='TG_CHECK') => new Promise(resolve=>handle({type},{},resolve));
  return {send,calls};
}

test('late rows and a replaced row set can recover within three check attempts', async t=>{
  const {send,calls} = await worker(t,{
    extract:(n,row)=>n === 1 ? [] : [row],
    mount:(n,ok)=>n === 1 ? false : ok
  });
  const result = await send();
  assert.equal(result.attempts,3);
  assert.equal(result.report.badges,1);
  assert.deepEqual(calls,{queries:3,reads:3,panels:2,writes:0});
});

test('a permanently empty list stops and gives guidance without saving anything', async t=>{
  const {send,calls} = await worker(t,{extract:()=>[]});
  const result = await send();
  assert.equal(result.ok,false);
  assert.match(result.error,/populated inbox/);
  assert.deepEqual(calls,{queries:3,reads:3,panels:0,writes:0});
});

test('a persistent offscreen layout returns partial counts after bounded retries', async t=>{
  const {send,calls} = await worker(t,{mount:(_,ok)=>({...ok,visible:0})});
  const result = await send();
  assert.equal(result.report.visible,0);
  assert.equal(result.attempts,3);
  assert.equal(calls.writes,0);
});

test('a failed cleanup never injects more controls', async t=>{
  const {send,calls} = await worker(t,{mount:(_,ok)=>({...ok,cleaned:false,visible:0})});
  assert.equal((await send()).report.cleaned,false);
  assert.equal(calls.reads,1);
});

for (const [name,changeTab] of Object.entries({tab:{id:10},account:{url:'https://mail.google.com/mail/u/1/#inbox'}})) {
  test('a changed '+name+' stops retries before reading another list', async t=>{
    const {send,calls} = await worker(t,{extract:()=>[],changeTab});
    assert.match((await send()).error,/list changed/);
    assert.deepEqual(calls,{queries:2,reads:1,panels:0,writes:0});
  });
}

test('a regular scan is saved exactly once even if the overlay cannot mount', async t=>{
  const {send,calls} = await worker(t,{mount:()=>false});
  const result = await send('THREADGUARD_SCAN');
  assert.equal(result.mounted,false);
  assert.deepEqual(calls,{queries:1,reads:1,panels:1,writes:1});
});
