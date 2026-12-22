// Preview-only checks. Never resolve, open or return URLs or matched secrets.
const controls = /[\u200b\u202a-\u202e\u2066-\u2069\ufeff]/gu;
// Match an action and its object together. Merely receiving a code is common.
const request = /\b(?:send|provide|share|confirm|submit|enter|disclose|reply with|forward|berikan|beri|hantar(?:kan)?|kongsi(?:kan)?|masukkan|sahkan)\s+(?:(?:us|me|your|the|our|my|kod|nombor|maklumat|kami|anda)\s+){0,3}(?:password|passcode|one[- ]time (?:code|password|passcode)|verification code|otp|tac|pin|cvv|bank (?:details|account number)|(?:credit |debit )?card (?:number|details)|kata laluan|kod pengesahan|akaun bank|kad kredit)\b/giu;
const caution = /\b(?:never|do not|don't|won't|cannot|can't|jangan|tidak|usah|dilarang)\b[^.!?;\n]{0,55}$/iu;
const pressure = /\b(?:account (?:is |will be |has been )?(?:blocked|locked|suspended|disabled)|avoid suspension|final warning|immediately|within 24 hours|akaun (?:anda )?(?:akan |telah )?(?:disekat|digantung|dikunci)|amaran terakhir|segera)\b/i;
const action = /\b(?:verify (?:your |the )?(?:account|identity|details)|sign in|log in|click (?:here|the link)|sahkan (?:akaun|identiti)|log masuk|klik (?:di sini|pautan))\b/i;

function disguisedLink(text) {
  for (const [raw] of text.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
    try {
      const url = new URL(raw);
      if (url.username || url.password) return true;
    } catch { /* A Gmail preview can truncate a URL. */ }
  }
  return false;
}

export function phishingSignals(message, address) {
  const signals = [];
  const sender = String(message.sender || '');
  if (sender !== sender.replace(controls, '')) {
    signals.push('The sender contains invisible or text-direction characters.');
  }
  if (address) {
    const name = sender.replace(/<[^<>]+>\s*$/, '').normalize('NFKC').toLowerCase();
    const shown = name.match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [];
    if (shown.some(value => value !== address)) {
      signals.push('The display name shows a different email address from the sender field.');
    }
  }
  const text = [message.subject, message.snippet].map(value =>
    String(value || '').normalize('NFKC').replace(controls, '').replace(/’/g,"'").replace(/\s+/g,' ')
  ).join('\n');
  for (const match of text.matchAll(request)) {
    if (!caution.test(text.slice(Math.max(0, match.index - 80), match.index))) {
      signals.push('The preview asks for a password, private code or financial details.');
      break;
    }
  }
  if (pressure.test(text) && action.test(text)) {
    signals.push('The message pairs urgent language with a request to click, sign in or verify an account.');
  }
  if (disguisedLink(text)) {
    signals.push('A visible link includes a username before the website address. Check the destination carefully.');
  }
  return signals;
}
