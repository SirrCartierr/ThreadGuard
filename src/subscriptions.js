import { senderKey } from './model.js';

export function subscriptionGroups(messages) {
  const groups = new Map();
  for (const m of messages) {
    const content = m.subject + ' ' + (m.snippet || '');
    if (['important','transactional'].includes(m.category)) continue;
    if (m.category !== 'promotional' && !/newsletter|unsubscribe|digest|berhenti melanggan|buletin/i.test(content)) continue;
    const key = senderKey(m.sender);
    if (!key) continue;
    const group = groups.get(key) ?? {key, sender:m.sender, count:0, unread:0, known:0, alerts:0, phishing:0, unwanted:0};
    group.count++;
    if (typeof m.unread === 'boolean') group.known++;
    if (m.unread === true) group.unread++;
    if (m.warnings?.length) group.phishing++;
    if (m.alert || m.category === 'spam') group.alerts++;
    if (m.decision === 'filter') group.unwanted++;
    groups.set(key,group);
  }
  return [...groups.values()].map(g => {
    const allUnread = g.known === g.count && g.unread === g.count;
    const suggestion = g.phishing ? 'Review possible phishing' : g.alerts ? 'Review spam alert' :
      g.count >= 2 && (g.unwanted === g.count || allUnread) ? 'Consider unsubscribing' :
      g.count >= 2 ? 'Recurring sender' : 'Possible mailing list';
    return {...g,suggestion};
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
