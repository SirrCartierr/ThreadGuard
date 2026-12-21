// Injected only after the user requests a scan. Gmail's DOM is not a public API.
(() => {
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
    const subject = clean(row.querySelector('.bog')?.textContent, 240);
    const senderEl = row.querySelector('span[email]') || row.querySelector('.yW .zF, .yW .yP');
    const address = clean(senderEl?.getAttribute('email'), 254);
    const name = clean(senderEl?.getAttribute('name') || senderEl?.textContent, 120);
    const sender = address && name && name !== address ? `${name} <${address}>` : address || name;
    const snippet = clean(row.querySelector('.y2')?.textContent, 400).replace(/^[\s–—-]+/, '');
    if (!subject || !sender) continue;
    const threadId = row.getAttribute('data-legacy-thread-id') || row.getAttribute('data-thread-id') ||
      row.querySelector('[data-legacy-thread-id]')?.getAttribute('data-legacy-thread-id');
    const id = `gmail-${threadId ? hash(threadId) : hash(sender + '|' + subject + '|' + snippet)}`;
    messages.push({ id, sender, subject, snippet, receivedAt: Date.now() });
  }
  return { messages };
})();
