import { loadState, saveState } from './store.js';

async function scanGmail() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.startsWith('https://mail.google.com/mail/')) {
    throw new Error('Open your Gmail inbox, then click ThreadGuard in that tab.');
  }
  const results = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/gmail.js'] });
  const messages = results[0]?.result?.messages || [];
  if (!messages.length) throw new Error('No email rows found. Open your Gmail inbox or a message list and try again.');
  const state = await loadState();
  // Retain just the most recent list, without merging mail from different tabs.
  state.liveMessages = [...new Map(messages.map(message => [message.id, message])).values()];
  state.mode = 'live';
  state.lastScan = Date.now();
  await saveState(state);
  return { count: state.liveMessages.length };
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type !== 'THREADGUARD_SCAN') return false;
  scanGmail().then(result => respond({ ok: true, ...result }))
    .catch(error => respond({ ok: false, error: error.message || 'Scan failed.' }));
  return true;
});
