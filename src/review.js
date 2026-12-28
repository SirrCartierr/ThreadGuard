import { trainPersonal } from './personal.js';
import { analyzeMessage, trainModel, senderKey, CATEGORIES, ruleAddress, RULE_CATEGORIES } from './model.js';

export function reviewRows(state, mode, rows) {
  const feedback = state.feedback.filter(item => item.mode === mode);
  const model = trainModel(feedback);
  const personal = state.personalPaused?.[mode] ? null : trainPersonal(feedback);
  return rows.map(row => {
    const result = analyzeMessage(row, model, state.preferences[mode], feedback, state.rules?.[mode]);
    const eligible = !result.decision && !result.alert && !result.warnings.length &&
      !['important','transactional','spam'].includes(result.category);
    const matches = eligible && personal ? personal.match(row) : 0;
    if (matches) {
      result.suggested = 'review';
      result.reason = 'Similar to ' + matches + ' messages you marked unwanted';
    }
    return {...result, matches};
  });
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
  const analysis = reviewRows(state, mode, [row])[0];
  if (remember === true) {
    if (!analysis.ruleCategories.includes(category)) {
      throw new Error('A rule is unavailable for this message. Save just the review.');
    }
    setRule(state, mode, ruleAddress(row), category, decision);
  }
  const item = {
    id: row.id, mode, category, decision, sender: senderKey(row.sender), subject: row.subject,
    text: `${row.subject} ${row.snippet || ''}`.slice(0, 700), savedAt: Date.now()
  };
  if (analysis.warnings.length) item.reviewedSender = row.sender;
  const rest = state.feedback.filter(f => f.mode !== mode || f.id !== row.id);
  state.feedback = [...rest, item].slice(-1000);
}

// Only these annotations go back to the tab that collected the previews.
export function annotations(state, mode, rows) {
  return reviewRows(state, mode, rows).map(({ id, category, suggested, decision, matches, alert, warnings, reason, ruleCategories, evidence }) =>
    ({ id, category, suggested, decision, matches, alert, warnings, reason, ruleCategories, evidence }));
}
