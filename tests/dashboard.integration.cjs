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
});
