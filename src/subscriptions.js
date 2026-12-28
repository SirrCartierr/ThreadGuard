import { senderKey, ruleAddress } from './model.js';

export function subscriptionGroups(messages) {
  const groups = new Map();
  for (const m of messages) {
    const key = senderKey(m.sender);
    if (!key) continue;
    const group = groups.get(key) ?? {
      key, sender:m.sender, count:0, unread:0, known:0, alerts:0, phishing:0,
      unwanted:0, kept:0, protectedCount:0, addressKnown:true
    };
    groups.set(key,group);
    // Even a non-list preview can make unsubscribe advice inappropriate.
    if (!ruleAddress(m)) group.addressKnown = false;
    if (m.warnings?.length) group.phishing++;
    if (m.alert || m.category === 'spam') group.alerts++;
    if (['important','transactional'].includes(m.category)) {
      group.protectedCount++;
      continue;
    }
    const content = m.subject + ' ' + (m.snippet || '');
    if (m.category !== 'promotional' && !/\b(?:newsletter|unsubscribe|digest|berhenti melanggan|buletin)\b/i.test(content)) continue;
    group.count++;
    if (typeof m.unread === 'boolean') group.known++;
    if (m.unread === true) group.unread++;
    if (m.decision === 'filter') group.unwanted++;
    if (m.decision === 'keep') group.kept++;
  }
  return [...groups.values()].filter(g => g.count).map(g => {
    const allUnread = g.known === g.count && g.unread === g.count;
    const blocked = Boolean(g.phishing || g.alerts || !g.addressKnown);
    const candidate = !blocked && !g.kept && !g.protectedCount && g.count >= 2 && (g.unwanted === g.count || allUnread);
    const suggestion = g.phishing ? 'Review possible phishing' : g.alerts ? 'Review spam alert' :
      !g.addressKnown ? 'Address unavailable' : g.protectedCount ? 'Also sends important mail or receipts' :
      candidate ? 'Consider unsubscribing' :
      g.count >= 2 ? 'Recurring sender' : 'Possible mailing list';
    return {...g,suggestion,blocked,candidate};
  }).sort((a,b) => b.count-a.count || a.key.localeCompare(b.key));
}

export function applyPreferences(state,keys,choice) {
  if (!['','filter','keep'].includes(choice)) throw new Error('Unknown preference');
  const next = new Map(Object.entries(state.preferences[state.mode] || {}));
  for (const key of keys) {
    if (choice) next.set(key,choice);
    else next.delete(key);
  }
  state.preferences[state.mode] = Object.fromEntries(next);
}
