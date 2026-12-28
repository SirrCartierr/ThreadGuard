import { phishingSignals } from './phishing.js';
import { trainPersonal } from './personal.js';
import { analyzeMessage, trainModel, senderKey, CATEGORIES, ruleAddress, RULE_CATEGORIES } from './model.js';

export function reviewRows(state, mode, rows) {
  const feedback = state.feedback.filter(item => item.mode === mode);
  const model = trainModel(feedback);
  const canMatch = !state.personalPaused?.[mode] && feedback.filter(f => f.decision === 'filter').length >= 2;
  const personal = canMatch ? trainPersonal(feedback) : null;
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

// One dashboard, one current result. Edits replace the affected array or
// preference object. Never share cached previews between extension contexts.
export function createReviewCache() {
  let previous, result;
  return (state, rows) => {
    const mode = state.mode;
    const inputs = [rows, mode, state.feedback, state.preferences[mode], state.rules?.[mode], state.personalPaused?.[mode]];
    if (!previous || inputs.some((value, i) => value !== previous[i])) {
      result = reviewRows(state, mode, rows);
      previous = inputs;
    }
    return result;
  };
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
  const address = ruleAddress(row);
  if (remember === true) {
    const analysis = reviewRows(state, mode, [row])[0];
    if (!analysis.ruleCategories.includes(category)) {
      throw new Error('A rule is unavailable for this message. Save just the review.');
    }
    setRule(state, mode, address, category, decision);
  }
  const item = {
    id: row.id, mode, category, decision, sender: senderKey(row.sender), subject: row.subject,
    text: `${row.subject} ${row.snippet || ''}`.slice(0, 700), savedAt: Date.now()
  };
  if (phishingSignals(row, address).length) item.reviewedSender = row.sender;
  const rest = state.feedback.filter(f => f.mode !== mode || f.id !== row.id);
  state.feedback = [...rest, item].slice(-1000);
}

// Only these annotations go back to the tab that collected the previews.
export function annotations(state, mode, rows) {
  return reviewRows(state, mode, rows).map(({ id, category, suggested, decision, matches, alert, warnings, reason, ruleCategories, evidence }) =>
    ({ id, category, suggested, decision, matches, alert, warnings, reason, ruleCategories, evidence }));
}
