import { loadState } from './store.js';
import { reviewRows } from './review.js';
import { demoMessages } from './demo.js';
import { icon, spider } from './icons.js';

const el = id => document.getElementById(id);
el('brand').innerHTML = '<span class="brand-mark">' + spider(33) + '</span><span class="brand-word">Thread<span>Guard</span></span>';
el('emblem').innerHTML = spider(96);
el('settings').innerHTML = icon('settings');
el('local').innerHTML = icon('lock', 14) + ' On device';
el('dashboard').innerHTML += icon('external',15);
el('review').innerHTML += icon('arrow',17);
el('scan').innerHTML = icon('scan',17) + ' Scan this Gmail tab';
const open = hash => chrome.tabs.create({url: chrome.runtime.getURL('dashboard.html#' + hash)});
el('settings').onclick = () => open('settings');
el('dashboard').onclick = () => open('overview');
el('review').onclick = () => open('review');
async function renderPopup() {
  const state = await loadState();
  const demo = state.mode === 'demo';
  const rows = reviewRows(state,state.mode,demo ? demoMessages() : state.liveMessages);
  const pending = rows.filter(m => m.suggested === 'review').length;
  el('mode').textContent = demo ? 'DEMO INBOX' : rows.length ? 'LATEST GMAIL SCAN' : 'NO SAVED SCAN';
  el('count').textContent = pending;
  el('summary').textContent = rows.length + ' analysed · ' + rows.filter(m => m.alert).length + ' potential spam';
  const count = rows.filter(m => m.warnings.length).length;
  el('phishing').hidden = !count;
  el('phishing').textContent = 'Review ' + count + ' phishing warning' + (count === 1 ? '' : 's') + ' →';
  el('phishing').onclick = () => open('phishing');
  const matches = rows.filter(m => m.matches).length;
  el('personal').hidden = !matches;
  el('personal').textContent = matches + ' personal ' + (matches === 1 ? 'match' : 'matches') + ' →';
  el('personal').onclick = () => open('personal');
  el('review').onclick = () => open(pending ? 'review' : 'inbox');
}
el('scan').onclick = async () => {
  el('diagnostic').hidden = true;
  el('check').disabled = el('scan').disabled = true;
  el('note').textContent = 'Reading the current Gmail list…';
  try {
    const result = await chrome.runtime.sendMessage({type:'THREADGUARD_SCAN'});
    if (!result?.ok) throw new Error(result?.error || 'Could not scan this tab.');
    await renderPopup();
    el('note').textContent = 'Scanned ' + result.count + ' rows. ' + (result.mounted ? 'Close this popup to try the badges and sidebar in Gmail.' : 'Open Review emails below. The Gmail overlay was unavailable.');
  } catch (e) { el('note').textContent = e.message; }
  finally { el('check').disabled = el('scan').disabled = false; }
};
try { await renderPopup(); }
catch (error) {
  el('note').textContent = error.message;
  el('scan').disabled = el('check').disabled = true;
}

el('check').onclick = async () => {
  const output = el('diagnostic');
  el('check').disabled = el('scan').disabled = true;
  output.hidden = false;
  output.dataset.status = 'busy';
  el('check').textContent = 'Checking Gmail…';
  output.textContent = 'Checking this Gmail list without storing previews…';
  try {
    const {ok, report:r, error, attempts} = await chrome.runtime.sendMessage({type:'TG_CHECK'});
    if (!ok || !r) throw new Error(error || 'Check unavailable');
    const tests = ['toolbar','sidebar','filters','detail','cleaned'];
    const failures = tests.filter(key => !r[key]);
    const pass = r.visible > 0 && r.badges === r.previews && r.previews === r.candidates && !failures.length;
    const summary = pass ? 'Gmail compatibility passed' : 'Partial Gmail compatibility';
    const metrics = r.candidates+' rows · '+r.previews+' previews · '+r.badges+' badges · '+r.visible+' in view · '+r.statusKnown+' with read status';
    const retry = attempts > 1 ? ' · attempt ' + attempts : '';
    const details = failures.length ? 'Check failed for ' + failures.join(', ') + '.' :
      'Toolbar, sidebar, filters, detail and cleanup passed.';
    const hint = !r.cleaned ? ' Refresh Gmail to remove remaining controls.' :
      !r.visible ? ' Scroll to a conversation and retry.' :
      !pass ? ' Wait for the list to load fully and retry.' : '';
    output.dataset.status = pass ? 'pass' : 'partial';
    output.textContent = summary + retry + '\n' + metrics + '\n' + details + hint + ' No scan saved.';
  } catch (e) {
    output.dataset.status = 'partial';
    output.textContent = e.message + ' No scan saved.';
  } finally {
    el('check').textContent = 'Test Gmail compatibility';
    output.scrollIntoView?.({block:'nearest'});
    el('check').disabled = el('scan').disabled = false;
  }
};
