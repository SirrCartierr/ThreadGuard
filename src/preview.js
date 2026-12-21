import { loadState, saveState } from './store.js';
import { demoMessages } from './demo.js';
import { CATEGORIES } from './model.js';
import { annotations, recordReview } from './review.js';
import { mountPanel } from './panel.js';
import { panelCSS } from './panel-style.js';

const rows = demoMessages();
const handles = new Map();
const samples = document.querySelector('#samples');
for (const message of rows) {
  const row = document.createElement('div');
  row.className = 'sample-row';
  const sender = document.createElement('strong');
  sender.textContent = message.sender.split(' <')[0];
  const subject = document.createElement('div');
  const anchor = document.createElement('span');
  anchor.textContent = message.subject;
  subject.append(anchor);
  row.append(sender,subject);
  samples.append(row);
  handles.set(message.id,{row,anchor,message,valid:()=>anchor.isConnected});
}
async function request({id,category,decision,remember}) {
  const state = await loadState();
  recordReview(state,'demo',rows.find(row => row.id === id),category,decision,remember);
  await saveState(state);
  return {ok:true,items:annotations(state,'demo',rows)};
}
async function show() {
  control.dispose?.();
  const state = await loadState();
  mountPanel({items:annotations(state,'demo',rows),categories:CATEGORIES,css:panelCSS},control);
}
const control = {handles,request,url:location.href};
document.querySelector('#restore').onclick = show;
window.addEventListener('pageshow', e => { if (e.persisted) show(); });
await show();
