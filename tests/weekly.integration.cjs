const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');

const tick = () => new Promise(resolve=>setImmediate(resolve));
async function mount(t) {
  const {weekDays} = await import('../src/insights.js');
  const {initialState,STORAGE_KEY} = await import('../src/store.js');
  const {window} = new JSDOM(readFileSync('dashboard.html','utf8'), {url:'http://localhost/dashboard.html'});
  t.after(()=>window.close());
  for (const key of ['window','document','FormData','location','localStorage','confirm']) {
    const old = global[key];
    global[key] = window[key];
    t.after(()=>{global[key]=old;});
  }
  window.scrollTo = ()=>{};
  window.HTMLDialogElement.prototype.showModal = function(){this.open=true;};
  window.HTMLDialogElement.prototype.close = function(){this.open=false;};
  const rows = ['list','list','suspect','other'].map((name,i)=>({
    id:'mail-'+i, sender:name+'@example.org',subject:'Weekly newsletter deals',
    snippet:'Weekend discount special promotion newsletter',unread:true,receivedAt:Date.now()
  }));
  rows[2].snippet = 'Send your PIN. https://untrusted.example/unsubscribe';
  rows[3].snippet += ' list@example.org';
  const days = weekDays();
  const state = {...initialState(),mode:'live',liveMessages:rows,
    history:[{day:days[4].day,total:13,flagged:2,pending:3,promotions:5},
      {day:days[6].day,total:4,flagged:1,pending:4,promotions:4}]};
  localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  await import('../src/dashboard.js?test='+encodeURIComponent(t.name));
  return {find:s=>document.querySelector(s),saved:()=>JSON.parse(localStorage.getItem(STORAGE_KEY))};
}

test('weekly chart selects days and supports pausing and clearing without deleting the last scan',async t=>{
  const {find,saved} = await mount(t);
  const days = document.querySelectorAll('[data-day]');
  assert.equal(days.length,7);
  assert.equal(days[5].disabled,true);
  assert.match(find('.week-detail').textContent,/4 previews/);
  days[4].click();
  assert.match(find('.week-detail').textContent,/13 previews/);
  assert.equal(days[6].getAttribute('aria-pressed'),'false');
  find('[data-page="settings"]').click();
  find('[data-action="history-toggle"]').click(); await tick();
  assert.equal(saved().insightsOff,true);
  find('[data-page="overview"]').click();
  assert.equal(find('.week-panel'),null);
  find('[data-page="settings"]').click();
  global.confirm=()=>false;
  find('[data-action="history-clear"]').click();
  assert.equal(saved().history.length,2);
  global.confirm=()=>true;
  find('[data-action="history-clear"]').click(); await tick();
  assert.deepEqual(saved().history,[]);
  assert.equal(saved().liveMessages.length,4);
});

test('list filters scope batch actions, exact-sender inspection and fixed Gmail links',async t=>{
  const {find,saved} = await mount(t);
  find('[data-page="subscriptions"]').click();
  find('[data-list-filter="check"]').click();
  find('[data-guide="suspect@example.org"]').click();
  assert.equal(find('dialog a'),null);
  assert.match(find('dialog').textContent,/Avoid links/);
  find('[data-action="close"]').click();
  find('[data-list-filter="consider"]').click();
  assert.equal(document.querySelectorAll('.list-choice').length,1);
  find('[data-guide="list@example.org"]').click();
  assert.equal(find('dialog a').href,'https://mail.google.com/mail/');
  find('dialog [data-inspect]').click();
  assert.equal(find('dialog').open,false);
  assert.equal(document.querySelectorAll('.mail-row').length,2);
  find('[data-page="subscriptions"]').click();
  find('[data-list-filter="repeat"]').click();
  find('#all-lists').click();
  find('[data-bulk="filter"]').click(); await tick();
  assert.deepEqual(saved().preferences.live,{'list@example.org':'filter'});
});
