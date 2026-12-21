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
  el('mode').textContent = demo ? 'DEMO INBOX' : 'LATEST GMAIL SCAN';
  el('count').textContent = pending;
  el('summary').textContent = rows.length + ' analysed · ' + rows.filter(m => m.alert).length + ' potential spam';
  el('review').onclick = () => open(pending ? 'review' : 'inbox');
}
el('scan').onclick = async () => {
  el('scan').disabled = true;
  el('note').textContent = 'Reading the current Gmail list…';
  try {
    const result = await chrome.runtime.sendMessage({type:'THREADGUARD_SCAN'});
    if (!result?.ok) throw new Error(result?.error || 'Could not scan this tab.');
    await renderPopup();
    el('note').textContent = 'Scanned ' + result.count + ' rows. ' + (result.mounted ? 'Close this popup to try the badges and sidebar in Gmail.' : 'Open Review emails below. The Gmail overlay was unavailable.');
  } catch (e) { el('note').textContent = e.message; }
  finally { el('scan').disabled = false; }
};
await renderPopup();
