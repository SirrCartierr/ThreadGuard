import { analyzeMessage, trainModel, senderKey, CATEGORIES } from './model.js';

export function reviewRows(state, mode, rows) {
  const feedback = state.feedback.filter(item => item.mode === mode);
  const model = trainModel(feedback);
  return rows.map(row => analyzeMessage(row, model, state.preferences[mode], feedback));
}

export function recordReview(state, mode, row, category, decision) {
  if (!row || !CATEGORIES.includes(category) || !['keep', 'filter'].includes(decision)) {
    throw new Error('Please select a valid message, category and action.');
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
  return reviewRows(state, mode, rows).map(({ id, category, suggested, decision, alert, reason, evidence }) =>
    ({ id, category, suggested, decision, alert, reason, evidence }));
}
