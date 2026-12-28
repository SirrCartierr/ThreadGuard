import { recordSnapshot } from './insights.js';
import { loadState, saveState } from './store.js';
import { annotations, recordReview } from './review.js';
import { mountPanel } from './panel.js';
import { panelCSS } from './panel-style.js';
import { CATEGORIES } from './model.js';

const gmail = url => url?.startsWith('https://mail.google.com/mail/');

async function scanGmail(check = false) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!gmail(tab?.url)) throw new Error('Open your Gmail inbox, then click ThreadGuard in that tab.');
  const target = {tabId: tab.id};
  const [scan] = await chrome.scripting.executeScript({target, files:['src/gmail.js']});
  const messages = scan?.result?.messages;
  if (!messages?.length) throw new Error('Open a loaded Gmail message list and try scanning again.');
  const state = await loadState();
  state.liveMessages = [...new Map(messages.map(message => [message.id, message])).values()];
  state.mode = 'live';
  state.lastScan = Date.now();
  state.scanId = crypto.randomUUID();
  state.scanTab = tab.id;
  const items = annotations(state, 'live', state.liveMessages);
  if (!check) {
    recordSnapshot(state, items);
    await saveState(state);
  }
  let mounted = false;
  try {
    // Pin the second injection to the document that supplied the rows.
    const [result] = await chrome.scripting.executeScript({
      target:scan.documentId ? {...target, documentIds:[scan.documentId]} : target,
      func:mountPanel, args:[{items, check, scanId:state.scanId, css:panelCSS, categories:CATEGORIES}]
    });
    if (check) {
      const report = result?.result;
      if (!report || typeof report.badges !== 'number') throw new Error('The Gmail list changed. Try again.');
      return {report: {
        candidates: scan.result.candidates, previews:state.liveMessages.length,
        statusKnown:state.liveMessages.filter(row => typeof row.unread === 'boolean').length,
        badges:report.badges, visible:report.visible, toolbar:report.toolbar,
        sidebar:report.sidebar, filters:report.filters, detail:report.detail, cleaned:report.cleaned
      }};
    }
    mounted = result?.result === true;
  } catch {
    if (check) throw new Error('Could not complete the Gmail layout check. Refresh Gmail and retry.');
    // Gmail may navigate between extraction and rendering. Dashboard still works.
  }
  return { count:state.liveMessages.length, mounted };
}

async function panelRequest(message, sender) {
  const state = await loadState();
  if (!gmail(sender.url) || sender.frameId !== 0 || sender.tab?.id !== state.scanTab ||
      !state.scanId || message.scanId !== state.scanId) {
    throw new Error('This scan has expired. Scan this Gmail tab again.');
  }
  if (message.type === 'TG_REVIEW') {
    const row = state.liveMessages.find(item => item.id === message.id);
    recordReview(state, 'live', row, message.category, message.decision, message.remember);
    await saveState(state);
  }
  return {items:annotations(state, 'live', state.liveMessages)};
}

let pending = Promise.resolve();
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  const check = message?.type === 'TG_CHECK';
  const scan = check || message?.type === 'THREADGUARD_SCAN';
  if (!scan && !['TG_REVIEW','TG_REFRESH'].includes(message?.type)) return false;
  if (scan && sender.tab) return false;
  pending = pending.then(() => scan ? scanGmail(check) : panelRequest(message, sender))
    .then(result => respond({ok:true,...result}))
    .catch(error => respond({ok:false,error:error.message || 'Request failed.'}));
  return true;
});
