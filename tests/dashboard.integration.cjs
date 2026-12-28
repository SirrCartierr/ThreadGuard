// Run with the optional jsdom dependency. Uses only the built-in demo inbox.
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');

test('dashboard rules can be created, changed and removed without losing a review', async t => {
  const dom = new JSDOM(readFileSync('dashboard.html','utf8'), {url:'http://localhost/dashboard.html#phishing'});
  const {window} = dom;
  for (const key of ['window','document','FormData','location','localStorage']) {
    const original = global[key];
    global[key] = window[key];
    t.after(() => { global[key] = original; });
  }
  t.after(() => window.close());
  window.scrollTo = () => {};
  window.HTMLDialogElement.prototype.showModal = function() { this.open = true; };
  window.HTMLDialogElement.prototype.close = function() { this.open = false; };
  const $ = selector => document.querySelector(selector);
  const saved = () => JSON.parse(localStorage.getItem('threadguard.v1'));
  const change = (selector,value) => {
    const el = $(selector);
    el.value = value;
    el.dispatchEvent(new window.Event('change',{bubbles:true}));
  };
  const tick = () => new Promise(resolve => setImmediate(resolve));
  await import('../src/dashboard.js');
  assert.equal($('#category-filter').value,'phishing');
  assert.equal(document.querySelectorAll('.mail-row').length,1);
  $('.mail-row').click();
  assert.match($('.risk-card').textContent,/financial details/);
  assert.equal($('.remember').hidden,true);
  $('[data-action="close"]').click();
  change('#category-filter','all');
  $('[data-review="demo-0"]').click();
  assert.equal($('.remember').hidden, false);
  $('.remember input').click();
  change('select[name="category"]','transactional');
  assert.equal($('.remember').hidden, true);
  assert.equal($('.remember input').checked, false);
  change('select[name="category"]','promotional');
  $('.remember input').click();
  $('button[value="filter"]').click();
  await tick();
  assert.equal(saved().rules.demo[0].decision,'filter');
  $('[data-page="learning"]').click();
  assert.match($('.saved-rule').textContent,/offers@shopee.example/);
  change('[data-rule]','keep');
  await tick();
  assert.equal(saved().rules.demo[0].decision,'keep');
  change('[data-rule]','');
  await tick();
  assert.deepEqual(saved().rules.demo,[]);
  assert.equal($('.saved-rule'),null);
  assert.equal(saved().feedback[0].decision,'filter');
  $('[data-page="inbox"]').click();
  $('[data-review="demo-4"]').click();
  $('button[value="filter"]').click();
  await tick();
  $('[data-page="overview"]').click();
  assert.match($('.security-panel').textContent,/10 analysed · 2 flagged · 2 awaiting review/);
  $('[data-open-queue="flagged"]').click();
  assert.equal(document.querySelectorAll('.mail-row').length,2);
  assert.equal($('.mail-row').dataset.review,'demo-2');
  $('[data-page="overview"]').click();
  $('[data-open-queue="personal"]').click();
  assert.equal($('.mail-row').dataset.review,'demo-8');
  $('[data-page="learning"]').click();
  $('[data-action="toggle-personal"]').click();
  await tick();
  assert.equal(saved().personalPaused.demo,true);
  $('[data-open-queue="personal"]').click();
  assert.equal($('.mail-row'),null);
  $('[data-page="learning"]').click();
  $('[data-action="toggle-personal"]').click();
  await tick();
  global.confirm = () => false;
  t.after(()=>{delete global.confirm;});
  $('[data-forget="demo-4"]').click();
  assert.equal(saved().feedback.length,2);
  global.confirm = () => true;
  $('[data-forget="demo-4"]').click();
  await tick();
  assert.equal(saved().feedback.length,1);
  $('[data-open-queue="personal"]').click();
  assert.equal($('.mail-row'),null);
});

test('Learning searches 1,000 corrections, paginates newest first and forgets a filtered review', async t => {
  const {window} = new JSDOM(readFileSync('dashboard.html','utf8'), {url:'http://localhost/dashboard.html#learning'});
  for (const key of ['window','document','location','localStorage','confirm']) {
    const original = global[key];
    global[key] = window[key];
    t.after(() => { global[key] = original; });
  }
  t.after(() => window.close());
  global.confirm = () => true;
  const feedback = Array.from({length:1000},(_,i)=>({
    id:'sample-'+i,mode:'demo',subject:'Sample '+i,sender:'sender'+i+'@example.org',
    category:i===1?'social':'other',decision:'keep',text:'Review local demo messages'
  }));
  localStorage.setItem('threadguard.v1',JSON.stringify({feedback}));
  await import('../src/dashboard.js?paging');
  const $ = q=>document.querySelector(q);
  const search = value=>{
    const input = $('#correction-search');
    input.value = value;
    input.dispatchEvent(new window.Event('input',{bubbles:true}));
    assert.equal($('#correction-search'),input);
  };
  assert.equal(document.querySelectorAll('[data-forget]').length,25);
  assert.equal($('[data-forget]').dataset.forget,'sample-999');
  $('[data-corrections="1"]').click();
  assert.equal($('[data-forget]').dataset.forget,'sample-974');
  search('SOCIAL');
  assert.equal($('[data-forget]').dataset.forget,'sample-1');
  search('Sample 444');
  assert.equal($('[data-forget]').dataset.forget,'sample-444');
  search('sender0@');
  assert.equal($('[data-forget]').dataset.forget,'sample-0');
  $('[data-forget]').click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.match($('#correction-list').textContent,/No matching/);
  search('');
  assert.match($('.correction-pages').textContent,/1–25 of 999/);
});
