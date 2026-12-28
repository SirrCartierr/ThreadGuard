// Injected only after the user requests a scan. Gmail's DOM is not a public API.
(() => {
  globalThis.__tgPanel?.dispose();
  const handles = new Map();
  const clean = (value, limit) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, limit);
  const hash = value => {
    let h = 2166136261;
    for (const c of value) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  };
  const rows = [...document.querySelectorAll('tr.zA, div.zA')]
    .filter(row => row.getClientRects().length && getComputedStyle(row).visibility !== 'hidden').slice(0, 200);
  const messages = [];
  for (const row of rows) {
    const anchor = row.querySelector('.bog');
    const subject = clean(anchor?.textContent, 240);
    const senderEl = row.querySelector('span[email]') || row.querySelector('.yW .zF, .yW .yP');
    const address = clean(senderEl?.getAttribute('email'), 254);
    const name = clean(senderEl?.getAttribute('name') || senderEl?.textContent, 120);
    const sender = address && name && name !== address ? `${name} <${address}>` : address || name;
    const snippet = clean(row.querySelector('.y2')?.textContent, 400).replace(/^[\s–—-]+/, '');
    if (!subject || !sender) continue;
    const readThreadId = () => row.getAttribute('data-legacy-thread-id') || row.getAttribute('data-thread-id') ||
      row.querySelector('[data-legacy-thread-id]')?.getAttribute('data-legacy-thread-id');
    const threadId = readThreadId();
    const id = `gmail-${threadId ? hash(threadId) : hash(sender + '|' + subject + '|' + snippet)}`;
    // Gmail uses distinct row classes. Unknown layouts should stay unknown.
    const unread = row.classList?.contains('zE') ? true : row.classList?.contains('yO') ? false : null;
    const message = { id, sender, subject, snippet, hasAddress: Boolean(address), unread, receivedAt: Date.now() };
    messages.push(message);
    handles.set(id, {anchor, row, message, valid: () =>
      anchor.isConnected && readThreadId() === threadId && row.querySelector('.bog') === anchor &&
      clean(anchor.textContent,240) === subject &&
      clean(senderEl?.getAttribute('email'),254) === address &&
      clean(senderEl?.getAttribute('name') || senderEl?.textContent,120) === name &&
      clean(row.querySelector('.y2')?.textContent,400).replace(/^[\s–—-]+/, '') === snippet
    });
  }
  // Handles stay in Chrome's isolated world. Only previews cross the worker boundary.
  if (handles.size) globalThis.__tgRows = { handles, url:globalThis.location?.href };
  else delete globalThis.__tgRows;
  return { messages, candidates:rows.length };
})();
