const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');

function expose(t, name, value) {
  const old = global[name];
  global[name] = value;
  t.after(()=>{global[name]=old;});
}
function page(t, name) {
  const {window} = new JSDOM(readFileSync(name+'.html','utf8'), {url:'http://localhost/'+name+'.html#settings'});
  t.after(()=>window.close());
  for (const key of ['window','document','location','localStorage']) expose(t,key,window[key]);
  return selector=>document.querySelector(selector);
}

test('only a fresh install opens the packaged guide and it requires no storage or Gmail access', async t=>{
  let installed;
  const opened=[];
  expose(t,'chrome',{
    runtime:{onInstalled:{addListener:fn=>{installed=fn;}},onMessage:{addListener(){}},getURL:p=>'chrome-extension://test/'+p},
    tabs:{create:({url})=>opened.push(url)}
  });
  await import('../src/background.js?install');
  for (const reason of ['update','chrome_update','shared_module_update']) await installed({reason});
  assert.deepEqual(opened,[]);
  await installed({reason:'install'});
  assert.deepEqual(opened,['chrome-extension://test/welcome.html']);
});

test('guide offers an offline demo and reveals storage details without navigating to Gmail',async t=>{
  const $=page(t,'welcome');
  await import('../src/welcome.js');
  assert.equal($('#try').getAttribute('href'),'preview.html');
  assert.equal($('#gmail-link').href,'https://mail.google.com/mail/');
  assert.ok($('.web-art svg'));
  $('#guide-link').click();
  assert.ok($('#local-info').open);
  assert.equal(document.activeElement.id,'gmail');
  assert.equal(localStorage.length,0);
});

async function settings(t) {
  const $=page(t,'dashboard');
  const {initialState,STORAGE_KEY}=await import('../src/store.js');
  const saved=()=>JSON.parse(localStorage.getItem(STORAGE_KEY));
  const write=s=>localStorage.setItem(STORAGE_KEY,JSON.stringify(s));
  write({...initialState(),mode:'live',scanTab:2,scanId:'scan',lastScan:9,
    liveMessages:[{id:'mail',subject:'Example',sender:'test@example.org',snippet:'Example preview'}],
    feedback:[{mode:'live',id:'example',decision:'keep',category:'other',text:'Example'}],
    history:[{day:'2026-12-01',total:5}],rules:{live:[{sender:'test@example.org',category:'social',decision:'keep'}]}});
  await import('../src/dashboard.js?launch='+encodeURIComponent(t.name));
  const clear=async()=>{ $('[data-action="clear-scan"]').click(); await new Promise(resolve=>setImmediate(resolve)); };
  return {$,write,saved,clear};
}

test('selective deletion can be cancelled and preserves reviews, history and rules',async t=>{
  const {$,saved,clear}=await settings(t);
  const original=saved();
  expose(t,'confirm',()=>false);
  await clear();
  assert.deepEqual(saved(),original);
  global.confirm=()=>true;
  await clear();
  delete original.scanId;
  delete original.scanTab;
  assert.deepEqual(saved(),{...original,lastScan:null,liveMessages:[]});
  assert.equal($('[data-action="clear-scan"]').disabled,true);
});

test('clearing a stale scan never clears a newer saved inbox',async t=>{
  const {write,saved,clear}=await settings(t);
  const newer={...saved(),scanId:'newer'};
  write(newer);
  expose(t,'confirm',()=>true);
  await clear();
  assert.deepEqual(saved(),newer);
});
