import { weekView } from './insights.js';
import { subscriptionGroups, applyPreferences } from './subscriptions.js';
import { trainPersonal } from './personal.js';
import { SEED_COUNT } from './seeds.js';
import { SPAM_DATA } from './weights.js';
import { createReviewCache, recordReview, setRule } from './review.js';
import { CATEGORIES, senderKey } from './model.js';
import { demoMessages } from './demo.js';
import { loadState, saveState, initialState } from './store.js';
import { icon, spider, webArt } from './icons.js';

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const labels = { important: 'Important', transactional: 'Transactional', promotional: 'Promotional', social: 'Social', spam: 'Spam', other: 'Other' };
const colors = { important: '#53c7a0', transactional: '#72a6f7', promotional: '#f5a85a', social: '#ae91f7', spam: '#f45167', other: '#777e92' };
const pages = [ ['overview', 'Overview', 'overview'], ['inbox', 'Email review', 'inbox'], ['subscriptions', 'Subscriptions', 'repeat'], ['learning', 'Learning', 'brain'], ['settings', 'Settings', 'settings'] ];
let state;
try { state = await loadState(); }
catch (error) {
  $('#main').textContent = error.message;
  throw error;
}
const route = location.hash.slice(1);
const queues = {
  review: {label:'Needs review', test:m => m.suggested === 'review'},
  flagged: {label:'All flags', test:m => m.warnings.length || m.alert || m.matches},
  phishing: {label:'Phishing warnings', test:m => m.warnings.length},
  alerts: {label:'Spam alerts', test:m => m.alert},
  personal: {label:'Personal matches', test:m => m.matches},
  filter: {label:'Marked unwanted', test:m => m.suggested === 'filter'},
  keep: {label:'Kept or suggested keep', test:m => m.suggested === 'keep'}
};
const queueRoute = Object.hasOwn(queues,route);
let page = queueRoute ? 'inbox' : pages.find(p => p[0] === route)?.[0] || 'overview';
let query = '';
let exactSender = '';
let listFilter = 'all';
let filter = queueRoute ? route : 'all';
let toastTimer;
const dashboardRows = createReviewCache();
let messages = [];
let correctionQuery = '';
let correctionPage = 0;
let correctionMode = state.mode;
let activeReview = null;
const sample = demoMessages();
const isExtension = Boolean(globalThis.chrome?.runtime?.id && globalThis.chrome?.storage?.local);

function toast(message) {
  const el = $('#toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3800);
}
function scopeFeedback() { return state.feedback.filter(f => f.mode === state.mode); }
function rebuild() {
  const raw = state.mode === 'demo' ? sample : state.liveMessages;
  messages = dashboardRows(state, raw);
  if (correctionMode !== state.mode || !state.feedback.length) {
    correctionMode = state.mode;
    correctionPage = 0;
    correctionQuery = '';
  }
}
function senderName(sender) { return String(sender || 'Unknown sender').replace(/\s*<[^>]+>\s*$/, '').trim() || senderKey(sender); }
function initials(sender) { return senderName(sender).split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase() || '?'; }
function chip(category) { return `<span class="chip ${esc(category)}"><i></i>${esc(labels[category] || 'Other')}</span>`; }
function displayTime(t) {
  const minutes = Math.max(0, Math.floor((Date.now() - t) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}
function brand() { return `<span class="brand-mark">${spider(35)}</span><span class="brand-word">Thread<span>Guard</span></span>`; }
function renderChrome() {
  $('#brand').innerHTML = brand();
  $('#navigation').innerHTML = pages.map(([id, title, symbol]) => `<button class="nav-item ${id === page ? 'active' : ''}" aria-label="${title}" title="${title}" data-page="${id}" ${id === page ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${title}</span>${id === 'inbox' && messages.filter(m => m.suggested === 'review').length ? `<b class="nav-count">${messages.filter(m => m.suggested === 'review').length}</b>` : ''}</button>`).join('');
  $('#privacy-card').innerHTML = `<span class="privacy-icon">${icon('lock', 18)}</span><div><strong>Local processing</strong><p>Analysis stays on this device.</p></div>`;
  const title = pages.find(p => p[0] === page)?.[1] || 'Overview';
  $('#breadcrumb').innerHTML = `<span>Workspace</span><b>/</b><strong>${title}</strong>`;
  $('#mode-badge').innerHTML = `<i></i>${state.mode === 'demo' ? 'Demo workspace' : 'Gmail workspace'}`;
}
function actionButtons() {
  return `${state.mode === 'demo' ? '<a class="button primary" href="preview.html">Try inbox sidebar</a>' : '<button class="button primary" data-action="scan">How to scan</button>'}<button class="button secondary" data-page="inbox" data-queue="pending">Review emails ${icon('arrow', 17)}</button>`;
}
function statCard(symbol, title, value, detail, tone) {
  return `<div class="stat-card"><div class="stat-top"><span>${esc(title)}</span><span class="stat-icon ${tone}">${icon(symbol, 19)}</span></div><strong>${value}</strong><small>${esc(detail)}</small></div>`;
}
function row(m) {
  const name = senderName(m.sender);
  return `<button class="mail-row" data-review="${esc(m.id)}"><span class="avatar ${esc(m.category)}">${esc(initials(m.sender))}</span><span class="mail-info"><strong>${esc(name)}</strong><span>${esc(m.subject)}</span></span><span class="row-chip">${m.warnings.length ? '<span class="chip spam">Phishing risk</span>' : m.matches ? '<span class="chip social">Personal match</span>' : m.alert && !m.decision ? '<span class="chip spam">Spam alert</span>' : m.decision ? '<span class="choice">' + (m.decision === 'filter' ? 'Unwanted' : 'Kept') + '</span>' : chip(m.category)}</span><span class="row-time">${displayTime(m.receivedAt)}</span><span class="row-arrow">${icon('arrow', 16)}</span></button>`;
}
function mixPanel() {
  const counts = Object.fromEntries(CATEGORIES.map(c => [c, messages.filter(m => m.category === c).length]));
  let cursor = 0;
  const stops = CATEGORIES.filter(c => counts[c]).map(c => {
    const start = cursor; cursor += counts[c] / messages.length * 100; return `${colors[c]} ${start}% ${cursor}%`;
  });
  const gradient = stops.length ? `conic-gradient(${stops.join(',')})` : '#282a35';
  return `<section class="panel mix-panel"><div class="panel-heading"><div><h2>Classification mix</h2><p>Distribution of analysed emails</p></div></div><div class="donut" style="--mix:${gradient}" role="img" aria-label="Classification distribution"><div><strong>${messages.length}</strong><span>emails</span></div></div><div class="legend">${CATEGORIES.map(c => `<div><span><i style="background:${colors[c]}"></i>${labels[c]}</span><strong>${counts[c]}</strong></div>`).join('')}</div></section>`;
}
function securityPanel() {
  const flagged = messages.filter(queues.flagged.test);
  const pending = flagged.filter(queues.review.test).length;
  const cards = [
    ['phishing','alert','Sender and preview checks'],
    ['alerts','shield','On-device spam detector'],
    ['personal','brain',state.personalPaused?.[state.mode] ? 'Paused in Learning' : 'Similar to unwanted mail']
  ];
  return `<section class="panel security-panel">
    <div class="panel-heading"><div><h2>Security review</h2>
    <p>${messages.length} analysed · ${flagged.length} flagged · ${pending} awaiting review</p></div>
    <button class="text-button" data-open-queue="flagged">All flags ${icon('arrow',16)}</button></div>
    <div class="signal-grid">${cards.map(([id,symbol,detail]) => {
      const count = messages.filter(queues[id].test).length;
      return `<button class="signal ${id}" data-open-queue="${id}">
        <span class="signal-icon">${icon(symbol,21)}</span>
        <span class="signal-info"><strong>${queues[id].label}</strong><small>${detail}</small></span>
        <b>${count}</b></button>`;
    }).join('')}</div>
    ${flagged.some(m => m.alert && m.warnings.length) ? '<p class="overlap">Some messages have both warnings. All flags counts each email once.</p>' : ''}
    </section>`;
}
function dayDetail(day) {
  if (!day) return '<p>Run a Gmail scan to start your weekly view.</p>';
  return `<strong>${esc(day.title)} · ${day.total} previews</strong>
    <dl>${[['Flagged',day.flagged],['Needs review',day.pending],['Promotional',day.promotions]]
      .map(([label,count]) => `<div><dt>${label}</dt><dd>${count}</dd></div>`).join('')}</dl>`;
}
function weeklyPanel() {
  if (state.mode === 'live' && state.insightsOff) return '';
  const days = weekView(state,messages);
  const latest = days.findLast(d => d.total);
  const max = Math.max(1,...days.map(d=>d.total || 0));
  return `<section class="panel week-panel">
    <div class="panel-heading"><div><h2>Last 7 days</h2><p>${state.mode === 'demo' ? 'Illustrative demo data' : 'Last manual scan each day · all Gmail accounts in this profile'}</p></div>
      <div class="week-key"><span>Previews</span><span>Flagged</span></div></div>
    <div class="week-body">
      <div class="week-chart" role="group" aria-label="Select a day for details">
      ${days.map(d=>`<button type="button" data-day="${d.day}" aria-pressed="${d === latest}" ${!d.total ? 'disabled' : ''}
        aria-label="${esc(d.title)} · ${d.total ? d.total+' previews, '+d.flagged+' flagged' : 'No scan'}">
        <span>${d.total || '–'}</span>
        <span class="track"><span class="volume" style="height:${100*(d.total||0)/max}%"><span style="height:${d.total ? 100*d.flagged/d.total : 0}%"></span></span></span>
        <span>${esc(d.label)}</span></button>`).join('')}
      </div>
      <div class="week-detail" aria-live="polite">${dayDetail(latest)}</div>
    </div>
    <p class="overlap">Counts reflect the list at scan time. A dash means no scan. The same email can appear on multiple days.</p>
    </section>`;
}
function overview() {
  const review = messages.filter(m => m.suggested === 'review').length;
  return `<div class="page-title"><div><div class="eyebrow">WORKSPACE OVERVIEW</div><h1>Overview</h1></div><span class="date-label">${icon('clock', 16)}${new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date())}</span></div>
    <section class="hero"><div class="hero-content"><span class="hero-label"><i></i> ${state.mode === 'demo' ? 'DEMO WORKSPACE' : 'LOCAL ANALYSIS'}</span><h2>${review ? review + (review === 1 ? ' email needs review' : ' emails need review') : messages.length ? 'Review complete' : 'Ready to scan'}</h2><p>${state.mode === 'demo' ? 'Try the sidebar with sample messages or review the queue here.' : messages.length ? 'These are results from your latest scan. Your choices only affect ThreadGuard.' : 'Open the extension from your Gmail tab to analyse a list.'}</p><div class="hero-actions">${actionButtons()}</div></div>${webArt()}</section>
    ${securityPanel()}
    ${weeklyPanel()}
    <div class="overview-grid"><section class="panel recent-panel"><div class="panel-heading"><div><h2>Recent emails</h2><p>${state.mode === 'demo' ? 'Sample inbox activity' : 'Most recently scanned'}</p></div><button class="text-button" data-page="inbox">View all ${icon('arrow', 16)}</button></div><div class="mail-list">${messages.slice(0, 6).map(row).join('') || '<p class="empty">Scan Gmail to see messages here.</p>'}</div></section>${mixPanel()}</div>`;
}
function filteredMessages() {
  const matches = queues[filter]?.test || (m => filter === 'all' || m.category === filter);
  const list = messages.filter(m => matches(m) &&
    (exactSender ? senderKey(m.sender) === exactSender : `${m.sender} ${m.subject} ${m.snippet}`.toLowerCase().includes(query.toLowerCase())));
  if (['flagged','phishing','alerts','personal','review'].includes(filter)) {
    const priority = m => (m.decision ? 4 : 0) + (m.warnings.length ? 0 : m.alert ? 1 : m.matches ? 2 : 3);
    list.sort((a,b) => priority(a) - priority(b));
  }
  return list;
}
function inbox() {
  const list = filteredMessages();
  return `<div class="page-title"><div><div class="eyebrow">MESSAGE WORKSPACE</div><h1>Email review</h1><p>Inspect predictions and teach ThreadGuard your preferences.</p></div><button class="button primary" data-action="scan">${icon('scan', 18)}How to scan</button></div>
    <section class="panel full-panel"><div class="toolbar"><label class="search-box">${icon('search', 18)}<input id="search" type="search" placeholder="Search emails" value="${esc(query)}"></label><select id="category-filter" aria-label="Filter emails"><option value="all">All categories</option>${Object.entries(queues).map(([id,q]) => `<option value="${id}" ${filter === id ? 'selected' : ''}>${q.label}</option>`).join('')}${CATEGORIES.map(c => `<option value="${c}" ${filter === c ? 'selected' : ''}>${labels[c]}</option>`).join('')}</select></div><div id="inbox-list" class="mail-list">${list.map(row).join('') || '<p class="empty">No matching emails.</p>'}</div></section>`;
}
function senderGuide(key) {
  const group = subscriptionGroups(messages).find(g=>g.key === key);
  if (!group) return;
  const dialog = $('#review-dialog');
  const caution = group.phishing || group.alerts
    ? 'A preview from this sender triggered a phishing or spam warning. Avoid links and replies. Review the warning in ThreadGuard and use Gmail’s reporting controls if appropriate.'
    : 'Gmail did not provide a usable address for every preview. Check the sender in Gmail before taking action.';
  dialog.innerHTML = `<div class="guide"><div class="dialog-heading"><h2 id="dialog-title">${group.blocked ? 'Check the sender' : 'Unsubscribe in Gmail'}</h2>
    <button class="close-button" data-action="close" aria-label="Close">×</button></div>
    <p class="guide-address"><bdi>${esc(group.key)}</bdi></p>
    ${group.blocked ? `<p class="alert-copy">${caution}</p>` : `
      ${group.protectedCount ? '<p class="alert-copy">This address also sends receipts or important updates. Consider a promotional category rule instead.</p>' : ''}
      <ol><li>Review the sender’s messages first. Only proceed if you recognise and trust this list.</li>
      <li>In the correct Gmail account, choose <strong>More → Manage subscriptions</strong> if available.</li>
      <li>Find this sender and check which lists are affected. Select <strong>Unsubscribe</strong> in Gmail only if you want to stop those emails.</li></ol>
      <p class="panel-note">Gmail may unsubscribe you from multiple lists for this sender. ThreadGuard never sends a request or follows links in mail.</p>`}
    <div class="setting-actions"><button class="button secondary" data-inspect="${esc(group.key)}">View emails</button>
    ${state.mode === 'live' && !group.blocked ? '<a class="button primary" href="https://mail.google.com/mail/" target="_blank" rel="noopener noreferrer">Open Gmail</a>' : ''}
    </div></div>`;
  dialog.showModal();
}
function subscriptions() {
  const all = subscriptionGroups(messages);
  const filters = [
    ['all','All',()=>true],
    ['repeat','Recurring',g=>g.count > 1],
    ['consider','Consider unsubscribing',g=>g.candidate],
    ['check','Check sender',g=>g.blocked]
  ];
  const groups = all.filter(filters.find(([id])=>id === listFilter)[2]);
  const prefs = state.preferences[state.mode] || {};
  const recurring = all.filter(g => g.count > 1).length;
  return `<div class="page-title"><div><div class="eyebrow">SENDER MANAGEMENT</div><h1>Subscriptions</h1><p>Likely mailing lists in ${state.mode === 'demo' ? 'the sample inbox' : 'your latest scan'}.</p></div></div>
    <section class="panel full-panel"><div class="panel-heading"><div><h2>${all.length} potential senders</h2><p>${recurring} recurring · ${messages.length} conversations analysed</p></div></div>
    <div class="list-filters" role="group" aria-label="Filter mailing lists">${filters.map(([id,name,test]) =>
      `<button data-list-filter="${id}" aria-pressed="${listFilter === id}">${name} <b>${all.filter(test).length}</b></button>`).join('')}</div>
    ${groups.length ? `<div class="batch">
    <label><input type="checkbox" id="all-lists"> Select visible</label>
    <span id="selected-lists" aria-live="polite">0 selected</span>
    <button class="button secondary" data-bulk="keep" disabled>Keep</button>
    <button class="button secondary" data-bulk="filter" disabled>Mark unwanted</button>
    <button class="text-button" data-bulk="" disabled>Use model</button></div>` : ''}
    ${groups.map(g => `<div class="sender-row"><input type="checkbox" class="list-choice" value="${esc(g.key)}" aria-label="Select ${esc(g.key)}">
    <div class="sender-info"><strong>${esc(senderName(g.sender))}</strong><span title="${esc(g.key)}">${esc(g.key)}</span>
    <span>${g.count} of ${messages.length} rows${g.known === g.count ? ' · '+g.unread+' unread' : ''} · ${g.suggestion}</span></div>
    <div class="list-actions"><button class="text-button" data-inspect="${esc(g.key)}">View emails</button>
    <button class="text-button" data-guide="${esc(g.key)}">${g.blocked ? 'Check sender' : 'Unsubscribe help'}</button></div>
    <select data-sender="${esc(g.key)}" aria-label="Preference for ${esc(g.key)}"><option value="">Use model</option><option value="keep" ${prefs[g.key] === 'keep' ? 'selected' : ''}>Keep sender</option><option value="filter" ${prefs[g.key] === 'filter' ? 'selected' : ''}>Mark unwanted</option></select></div>`).join('') || '<p class="empty">No mailing lists match this view.</p>'}
    <p class="panel-note">Counts refer to loaded conversations. Unread status alone cannot establish inactivity. Choices stay in ThreadGuard. Use Gmail’s own controls to unsubscribe from trusted lists.</p></section>`;
}
function updateSelection() {
  const boxes = [...document.querySelectorAll('.list-choice')];
  const count = boxes.filter(b => b.checked).length;
  $('#selected-lists').textContent = count+' selected';
  $('#all-lists').checked = count === boxes.length;
  $('#all-lists').indeterminate = count > 0 && count < boxes.length;
  document.querySelectorAll('[data-bulk]').forEach(b => b.disabled = !count);
}
async function setPreferences(keys, choice) {
  if (!keys.length) return;
  const old = state.preferences[state.mode];
  applyPreferences(state,keys,choice);
  try { await persist(); }
  catch (error) { state.preferences[state.mode] = old; render(); throw error; }
  render();
  toast(keys.length === 1 ? 'Sender preference saved.' : 'Saved preferences for '+keys.length+' senders.');
}
function ruleList() {
  const rules = state.rules?.[state.mode] || [];
  return `<section class="panel full-panel"><div class="panel-heading"><div><h2>Category rules</h2><p>These override sender preferences. Individual reviews always take priority.</p></div></div>
    ${rules.map(r => `<div class="sender-row saved-rule">
      <div class="sender-info"><strong>${esc(r.sender)}</strong><span>${esc(labels[r.category])} only</span></div>
      <select data-rule="${esc(r.sender)}" data-category="${esc(r.category)}" aria-label="Action for ${esc(r.category)} mail from ${esc(r.sender)}">
        <option value="keep" ${r.decision === 'keep' ? 'selected' : ''}>Keep</option>
        <option value="filter" ${r.decision === 'filter' ? 'selected' : ''}>Mark unwanted</option>
        <option value="">Remove rule</option>
      </select></div>`).join('') || '<p class="empty">To add a rule, open a promotional or social email and select “Remember my choice” before saving.</p>'}
    </section>`;
}
function correctionList(feedback) {
  if (!feedback.length) return '<p class="empty">No corrections yet. Open an email and save a review to teach the model.</p>';
  const term = correctionQuery.trim().toLowerCase();
  const results = feedback.filter(f => `${f.subject} ${f.sender} ${f.category}`.toLowerCase().includes(term)).reverse();
  const size = 25;
  correctionPage = Math.max(0, Math.min(correctionPage, Math.ceil(results.length / size) - 1));
  const start = correctionPage * size;
  const end = Math.min(start + size, results.length);
  const count = results.length ? `${start + 1}–${end} of ${results.length}` : 'No matching corrections';
  return `<div class="correction-pages">
    <span role="status">${count}</span>
    ${results.length > size ? `<button class="text-button" data-corrections="-1" ${start ? '' : 'disabled'}>Newer</button>
    <button class="text-button" data-corrections="1" ${end === results.length ? 'disabled' : ''}>Older</button>` : ''}
    </div>` + results.slice(start,end).map(f => `<div class="sender-row"><span class="avatar ${esc(f.category)}">${icon('check', 18)}</span><div class="sender-info"><strong>${esc(f.subject)}</strong><span>${esc(f.sender)} · ${esc(labels[f.category])} · ${f.decision === 'filter' ? 'Marked unwanted' : 'Keep'}</span></div><button class="text-button" data-forget="${esc(f.id)}" aria-label="Forget review for ${esc(f.subject)}">Forget</button></div>`).join('');
}
function learning() {
  const feedback = scopeFeedback();
  const paused = state.personalPaused?.[state.mode] === true;
  const {unwanted} = trainPersonal(feedback);
  const status = paused ? 'Paused' : unwanted < 2 ? 'Needs more examples' : 'Active';
  return `<div class="page-title"><div><div class="eyebrow">LOCAL MODEL</div><h1>Learning</h1><p>See how your corrections shape the local classifier.</p></div></div>
    <div class="stats-grid learning-stats">${statCard('brain', 'Spam detector', SPAM_DATA.training.toLocaleString('en-US'), 'Historical training emails', 'violet')}${statCard('check', 'Your corrections', feedback.length, 'In this workspace', 'neutral')}</div>
    <section class="panel full-panel settings-panel personal-settings">
      <div class="personal-heading"><h2>Personal matches</h2>
      <button class="button secondary" data-action="toggle-personal">${paused ? 'Resume matching' : 'Pause matching'}</button></div>
      <p><strong>${status}</strong> · ${unwanted} usable unwanted ${unwanted === 1 ? 'review' : 'reviews'}</p>
      <p>ThreadGuard suggests review when a preview resembles at least two emails you marked unwanted. A close match to a kept email cancels that suggestion. Pausing affects only this feature in this workspace.</p>
      ${state.mode === 'demo' ? '<p>Try marking the Shopee and Lazada offers unwanted. Look for Food Delivery under Personal matches.</p>' : ''}
      <button class="text-button" data-open-queue="personal">View matches ${icon('arrow',16)}</button>
    </section>
    ${ruleList()}
    <section class="panel full-panel"><div class="panel-heading"><div><h2>Recent corrections</h2><p>Open an email in review to change its category or preference.</p></div><button class="text-button" data-page="inbox">Review emails ${icon('arrow', 16)}</button></div>
    ${feedback.length ? `<div class="correction-tools">
      <label class="search-box">${icon('search',18)}<input type="search" id="correction-search" aria-label="Search corrections" placeholder="Search by subject, sender or category" value="${esc(correctionQuery)}"></label>
    </div>` : ''}
    <div id="correction-list">${correctionList(feedback)}</div>
    <p class="panel-note">The spam detector runs on this device. A separate category model learns from ${SEED_COUNT} English and Malay examples and your reviews. Your corrections stay in this workspace and never retrain the shared detector.</p></section>`;
}
function settings() {
  return `<div class="page-title"><div><div class="eyebrow">WORKSPACE CONTROLS</div><h1>Settings</h1><p>Manage your workspace and local data.</p></div><a class="button secondary" href="welcome.html">Quick start</a></div>
    <section class="panel full-panel settings-panel"><h2>Workspace</h2><p>Choose which data to display. Demo and Gmail feedback are stored separately.</p><div class="setting-actions"><button class="button ${state.mode === 'demo' ? 'primary' : 'secondary'}" data-mode="demo">Demo data</button><button class="button ${state.mode === 'live' ? 'primary' : 'secondary'}" data-mode="live" ${isExtension ? '' : 'disabled title="Requires the Chrome extension"'}>Gmail scans</button></div></section>
    <section class="panel full-panel settings-panel"><h2>Weekly insights</h2>
      <p>Keep one summary of your last Gmail scan per day across this Chrome profile. Each summary contains a date and counts only. Older days drop out of view after seven days and are removed on the next scan. Demo charts use sample data.</p>
      <div class="setting-actions"><button data-action="history-toggle" class="button secondary">${state.insightsOff ? 'Enable summaries' : 'Pause summaries'}</button>
      <button data-action="history-clear" class="button danger" ${state.history?.length ? '' : 'disabled'}>Clear summaries</button></div>
    </section>
    <section class="panel full-panel settings-panel"><h2>Privacy and storage</h2><p>The extension encrypts scanned senders, subjects, snippets and feedback in this Chrome profile. Anyone using the profile can still view them. A scan or temporary check reads the loaded Gmail list. Only regular scans save previews. Clearing the latest scan keeps reviews, which can contain message text, plus rules and daily counts. Feedback, category rules and sender preferences apply across Gmail accounts in this Chrome profile. Exports contain readable message details. Clearing local data leaves Gmail unchanged.</p><p><a class="text-button" href="https://github.com/SirrCartierr/ThreadGuard/blob/main/PRIVACY.md" target="_blank" rel="noopener noreferrer">Privacy policy on GitHub</a></p><div class="setting-actions"><button class="button secondary" data-action="export">${icon('external', 17)}Export local data</button><button class="button secondary" data-action="clear-scan" ${state.liveMessages.length ? '' : 'disabled'}>Clear latest scan</button><button class="button danger" data-action="reset">Clear local data</button></div></section>`;
}
function render() {
  rebuild(); renderChrome();
  $('#main').innerHTML = ({ overview, inbox, subscriptions, learning, settings }[page])();
}
async function persist() { await saveState(state); }
function showReview(id) {
  const m = messages.find(item => item.id === id); if (!m) return;
  activeReview = m;
  const dialog = $('#review-dialog');
  dialog.innerHTML = `<form id="review-form"><div class="dialog-heading"><div><div class="eyebrow">EMAIL REVIEW</div><h2 id="dialog-title">${esc(m.subject)}</h2></div><button type="button" class="close-button" data-action="close" aria-label="Close">×</button></div>
    <p class="dialog-sender">${esc(m.sender)}</p><div class="snippet">${esc(m.snippet || 'No preview available.')}</div>
    <div class="prediction">${chip(m.category)}<span>${esc(m.reason)} · ${m.suggested === 'review' ? 'Needs review' : m.suggested === 'filter' ? 'Unwanted' : 'Keep'}</span></div>
    ${m.warnings.length ? `<section class="risk-card"><strong>Possible phishing${m.alert ? ' · Spam alert' : ''}</strong>
      <ul>${m.warnings.map(reason => `<li>${esc(reason)}</li>`).join('')}</ul>
      <p>Open the official app or website yourself. Avoid links in this email and keep private codes to yourself.</p></section>` : ''}
    ${m.alert && !m.warnings.length ? '<p class="alert-copy">The preview resembles historical spam. Check the sender independently before following links. A category or sender preference cannot verify an email.</p>' : ''}
    ${!m.warnings.length && m.evidence.length ? `<p class="evidence">Words supporting the category · ${m.evidence.map(esc).join(', ')}</p>` : ''}
    <label class="field-label">Correct category<select name="category">${CATEGORIES.map(c => `<option value="${c}" ${c === m.category ? 'selected' : ''}>${labels[c]}</option>`).join('')}</select></label>
    <label class="remember" hidden><input type="checkbox" name="remember"><span>Remember my choice for <strong></strong> emails from ${esc(senderKey(m.sender))}</span></label>
    <p class="panel-note">Saving a review updates ThreadGuard locally. Gmail messages remain unchanged.</p>
    <div class="dialog-actions"><button type="submit" class="button secondary" name="decision" value="keep">${icon('check', 17)}Keep</button><button type="submit" class="button primary" name="decision" value="filter">${icon('filter', 17)}Mark unwanted</button></div></form>`;
  const category = dialog.querySelector('select');
  const remember = dialog.querySelector('.remember');
  function updateRule() {
    remember.hidden = !m.ruleCategories.includes(category.value);
    remember.querySelector('input').checked = false;
    remember.querySelector('strong').textContent = category.value;
  }
  category.onchange = updateRule;
  updateRule();
  dialog.showModal();
}
function scan() {
  const dialog = $('#review-dialog');
  dialog.innerHTML = `<div class="guide"><div class="dialog-heading"><h2 id="dialog-title">Scan a Gmail list</h2><button class="close-button" data-action="close" aria-label="Close">×</button></div>
    <ol><li>Open Gmail in Chrome and choose the inbox or label you want to scan.</li>
    <li>Click the ThreadGuard extension in Chrome’s toolbar.</li>
    <li>Choose <strong>Scan this Gmail tab</strong>, then select a badge or the floating ThreadGuard toolbar in Gmail.</li></ol>
    <p class="panel-note">ThreadGuard reads up to 200 loaded rows. The new list replaces the last scan on this device. Your feedback stays saved.</p>
    ${isExtension ? '<a href="https://mail.google.com/mail/" class="button primary" target="_blank" rel="noopener noreferrer">Open Gmail</a>' : '<p>Install the Chrome extension to use this feature. This preview uses sample data.</p>'}</div>`;
  dialog.showModal();
}
document.addEventListener('click', async event => {
  const target = event.target.closest('button'); if (!target) return;
  try {
    if (target.dataset.corrections) {
      correctionPage += Number(target.dataset.corrections);
      $('#correction-list').innerHTML = correctionList(scopeFeedback());
      const button = document.querySelector(`[data-corrections="${target.dataset.corrections}"]:enabled`) ||
        document.querySelector('[data-corrections]:enabled');
      button?.focus({preventScroll:true});
      return;
    }
    if (target.dataset.day) {
      const day = weekView(state,messages).find(d=>d.day === target.dataset.day);
      if (!day?.total) { render(); return; }
      document.querySelectorAll('[data-day]').forEach(b => b.setAttribute('aria-pressed', String(b === target)));
      $('.week-detail').innerHTML = dayDetail(day);
      return;
    }
    if (target.dataset.guide) { senderGuide(target.dataset.guide); return; }
    if (target.dataset.listFilter) { listFilter = target.dataset.listFilter; render(); return; }
    if (['history-clear','history-toggle'].includes(target.dataset.action)) {
      const next = structuredClone(state);
      if (target.dataset.action === 'history-clear') {
        if (!confirm('Clear daily Gmail counts? The last scan and your reviews will stay in place.')) return;
        next.history = [];
      } else next.insightsOff = !next.insightsOff;
      await saveState(next);
      state = next;
      render();
      toast(target.dataset.action === 'history-clear' ? 'Summaries cleared.' : next.insightsOff ? 'Summaries paused.' : 'Summaries enabled for future scans.');
      return;
    }
    if (target.dataset.openQueue) {
      exactSender = ''; page = 'inbox'; filter = target.dataset.openQueue; query = '';
      render(); $('#main').focus({preventScroll:true}); window.scrollTo(0,0); return;
    }
    if (target.dataset.forget || target.dataset.action === 'toggle-personal') {
      const next = structuredClone(state);
      const mode = next.mode;
      if (target.dataset.forget) {
        if (!confirm('Forget this review and its training example? Sender preferences and category rules will stay in place.')) return;
        next.feedback = next.feedback.filter(f => f.mode !== mode || f.id !== target.dataset.forget);
      } else {
        next.personalPaused ??= {};
        next.personalPaused[mode] = !next.personalPaused[mode];
      }
      await saveState(next);
      state = next;
      render();
      toast(target.dataset.forget ? 'Review forgotten.' : next.personalPaused[mode] ? 'Personal matching paused.' : 'Personal matching resumed.');
      return;
    }
    if (target.dataset.page) { exactSender = ''; listFilter = 'all'; page = target.dataset.page; query = ''; filter = target.dataset.queue && messages.some(m => m.suggested === 'review') ? 'review' : 'all'; render(); $('#main').focus({preventScroll:true}); window.scrollTo(0,0); return; }
    if (target.dataset.inspect) {
      if ($('#review-dialog').open) $('#review-dialog').close();
      exactSender = target.dataset.inspect;
      page = 'inbox'; query = exactSender; filter = 'all'; render(); window.scrollTo(0,0); return;
    }
    if (target.hasAttribute('data-bulk')) {
      const selected = [...document.querySelectorAll('.list-choice:checked')].map(b => b.value);
      await setPreferences(selected, target.dataset.bulk); return;
    }
    if (target.dataset.review) { showReview(target.dataset.review); return; }
    if (target.dataset.mode) { listFilter = 'all'; state.mode = target.dataset.mode; await persist(); render(); return; }
    switch (target.dataset.action) {
      case 'scan': await scan(); break;
      case 'close': $('#review-dialog').close(); break;
      case 'clear-scan': {
        const current = state;
        if (!current.liveMessages.length || !confirm('Clear the latest Gmail previews and remove their badges? Saved reviews may still contain message text. Rules and daily counts will stay.')) break;
        const next = await loadState();
        if (next.scanId !== current.scanId || next.lastScan !== current.lastScan) {
          state = next;
          render();
          toast('The scan changed. Check the latest scan before clearing.');
          break;
        }
        next.liveMessages = [];
        next.lastScan = null;
        delete next.scanId;
        delete next.scanTab;
        await saveState(next);
        state = next;
        exactSender = query = '';
        activeReview = null;
        render();
        toast('Latest scan cleared. Reviews and daily counts kept.');
        break;
      }
      case 'reset':
        if (confirm('Clear all ThreadGuard scans, summaries, rules, preferences and feedback on this device? Gmail will be unchanged.')) {
          const next = initialState();
          await saveState(next);
          state = next;
          activeReview = null;
          exactSender = query = '';
          filter = listFilter = 'all';
          render();
          toast('Local data cleared.');
        } break;
      case 'export': {
        const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a'); link.href = url; link.download = 'threadguard-local-data.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); break;
      }
    }
  } catch (error) { toast(error.message || 'Unable to save changes.'); }
});
document.addEventListener('change', async event => {
  const el = event.target;
  if (el.id === 'category-filter') { filter = el.value; render(); }
  if (el.id === 'all-lists') {
    document.querySelectorAll('.list-choice').forEach(box => box.checked = el.checked);
    updateSelection();
  }
  if (el.classList.contains('list-choice')) updateSelection();
  if (el.dataset.rule) {
    const next = structuredClone(state);
    try {
      setRule(next, state.mode, el.dataset.rule, el.dataset.category, el.value || null);
      await saveState(next);
      state = next;
      toast(el.value ? 'Rule updated.' : 'Rule removed. Individual reviews are unchanged.');
    } catch (error) { toast(error.message || 'Unable to save rule.'); }
    render();
  }
  if (el.dataset.sender) {
    try { await setPreferences([el.dataset.sender],el.value); }
    catch (error) { toast(error.message || 'Unable to save preference.'); }
  }
});
document.addEventListener('input', event => {
  if (event.target.id === 'correction-search') {
    correctionQuery = event.target.value;
    correctionPage = 0;
    $('#correction-list').innerHTML = correctionList(scopeFeedback());
  }
  if (event.target.id === 'search') {
    exactSender = ''; query = event.target.value;
    const list = filteredMessages(); $('#inbox-list').innerHTML = list.map(row).join('') || '<p class="empty">No matching emails.</p>';
  }
});
document.addEventListener('submit', async event => {
  if (event.target.id !== 'review-form') return;
  event.preventDefault();
  if (!activeReview) return;
  const category = new FormData(event.target).get('category');
  const decision = event.submitter?.value || 'keep';
  if (!CATEGORIES.includes(category) || !['keep', 'filter'].includes(decision)) return;
  const remember = event.target.elements.remember.checked;
  const next = structuredClone(state);
  try {
    recordReview(next, state.mode, activeReview, category, decision, remember);
    await saveState(next);
    state = next;
    $('#review-dialog').close();
    render();
    toast(remember ? 'Review and rule saved. Manage rules in Learning.' : 'Review saved. Local model updated.');
  }
  catch (error) { toast(error.message || 'Unable to save review.'); }
});
render();

if (isExtension) {
  let revision = 0;
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local' || !changes['threadguard.v1']) return;
    const current = ++revision;
    let next;
    try { next = await loadState(); }
    catch (error) { toast(error.message); return; }
    if (current !== revision || JSON.stringify(next) === JSON.stringify(state)) return;
    $('#review-dialog').close();
    activeReview = null;
    if (next.scanId !== state.scanId || next.mode !== state.mode) {
      exactSender = query = '';
      filter = listFilter = 'all';
    }
    state = next;
    render();
  });
}

// Returning via browser history may restore the dashboard from the back/forward cache.
window.addEventListener('pageshow', async event => {
  if (event.persisted) { state = await loadState(); render(); }
});
