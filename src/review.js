import { analyzeMessage, trainModel, senderKey, CATEGORIES, ruleAddress, RULE_CATEGORIES } from './model.js';

export function reviewRows(state, mode, rows) {
  const feedback = state.feedback.filter(item => item.mode === mode);
  const model = trainModel(feedback);
  return rows.map(row => analyzeMessage(row, model, state.preferences[mode], feedback, state.rules?.[mode]));
}

export function setRule(state, mode, sender, category, decision) {
  if (!['demo', 'live'].includes(mode) || !RULE_CATEGORIES.includes(category) ||
      !sender || ruleAddress({sender}) !== sender || !['keep', 'filter', null].includes(decision)) {
    throw new Error('Invalid sender rule.');
  }
  state.rules ??= {};
  const rest = (state.rules[mode] || []).filter(r => r.sender !== sender || r.category !== category);
  if (decision) rest.push({sender, category, decision});
  state.rules[mode] = rest;
}

export function recordReview(state, mode, row, category, decision, remember = false) {
  if (!row || !CATEGORIES.includes(category) || !['keep', 'filter'].includes(decision)) {
    throw new Error('Please select a valid message, category and action.');
  }
  if (remember === true) {
    if (!reviewRows(state, mode, [row])[0].ruleCategories.includes(category)) {
      throw new Error('A rule is unavailable for this message. Save just the review.');
    }
    setRule(state, mode, ruleAddress(row), category, decision);
  }
  const item = {
    id: row.id, mode, category, decision, sender: senderKey(row.sender), subject: row.subject,
    text: `${row.subject} ${row.snippet || ''}`.slice(0, 700), savedAt: Date.now()
  };
  const rest = state.feedback.filter(f => f.mode !== mode || f.id !== row.id);
  state.feedback = [...rest, item].slice(-1000);
}

// Only these annotations go back to the tab that collected the previews.
export function annotations(state, mode, rows) {
  return reviewRows(state, mode, rows).map(({ id, category, suggested, decision, alert, reason, ruleCategories, evidence }) =>
    ({ id, category, suggested, decision, alert, reason, ruleCategories, evidence }));
}
