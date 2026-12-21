import { vectorize, spamScore, decodeWeights } from './features.js';
import { SPAM_DATA } from './weights.js';
import { CATEGORIES, SEEDS } from './seeds.js';
export { CATEGORIES } from './seeds.js';

const detector = decodeWeights(SPAM_DATA);
export function spamAlert(text) {
  return spamScore(detector, vectorize(text)) >= SPAM_DATA.cutoff;
}

const STOP = new Set('the a an and or for to of in on your you is it with from this that be are our we at by as has have will anda yang untuk dan telah dari dengan pada dalam ini itu di ke'.split(' '));
export function tokenize(value) {
  return (String(value || '').toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [])
    .filter(word => !STOP.has(word)).slice(0, 300);
}

export function trainModel(feedback = []) {
  const documents = Object.fromEntries(CATEGORIES.map(c => [c, []]));
  for (const category of CATEGORIES) documents[category].push(...SEEDS[category]);
  for (const item of feedback) {
    if (CATEGORIES.includes(item.category) && typeof item.text === 'string') documents[item.category].push(item.text);
  }
  const vocabulary = new Set();
  const stats = {};
  for (const category of CATEGORIES) {
    const counts = new Map();
    let total = 0;
    for (const doc of documents[category]) for (const token of tokenize(doc)) {
      vocabulary.add(token); counts.set(token, (counts.get(token) || 0) + 1); total++;
    }
    stats[category] = { counts, total, documents: documents[category].length };
  }
  return { stats, vocabulary, documentCount: Object.values(stats).reduce((n, s) => n + s.documents, 0) };
}

export function classify(text, model = trainModel()) {
  const tokens = tokenize(text).filter(t => model.vocabulary.has(t));
  const scores = CATEGORIES.map(category => {
    const stat = model.stats[category];
    let score = Math.log(stat.documents / model.documentCount);
    for (const token of tokens) score += Math.log(((stat.counts.get(token) || 0) + 1) / (stat.total + model.vocabulary.size));
    return { category, score };
  }).sort((a, b) => b.score - a.score);
  const best = scores[0];
  const confidence = 1 / scores.reduce((sum, s) => sum + Math.exp(s.score - best.score), 0);
  // The score is a model estimate, and is deliberately not used to delete mail.
  const runner = model.stats[scores[1].category];
  const winner = model.stats[best.category];
  const evidence = Array.from(new Set(tokens)).map(token => ({
    token, weight: Math.log(((winner.counts.get(token) || 0) + 1) / ((runner.counts.get(token) || 0) + 1))
  })).filter(item => item.weight > 0 && /^\p{L}{3,}$/u.test(item.token))
    .sort((a,b) => b.weight - a.weight).slice(0,3).map(item => item.token);
  return { evidence, category: tokens.length ? best.category : 'other', confidence: tokens.length ? confidence : 0, matchedTokens: tokens.length };
}

export function senderKey(sender) {
  const value = String(sender || '').trim().toLowerCase();
  return (value.match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/i) || [value])[0];
}

export function analyzeMessage(message, model, preferences = {}, feedback = []) {
  const text = `${message.subject || ''} ${message.snippet || ''}`;
  const prediction = classify(text, model);
  const key = senderKey(message.sender);
  const correction = feedback.find(f => f.id === message.id);
  const choice = Object.hasOwn(preferences, key) ? preferences[key] : null;
  const alert = spamAlert(text);
  const category = correction?.category || prediction.category;
  // A shop can send both offers and receipts from the same address.
  const preference = choice === 'filter' && ['important','transactional'].includes(category) ? null : choice;
  const decision = correction?.decision || preference || null;
  const related = !decision && feedback.filter(item => item.sender === key && item.category === category);
  const latest = related && related.at(-1)?.decision;
  const learned = latest && related.length >= 2 && related.slice(-2).every(item => item.decision === latest) ? latest : null;
  // Explicit message reviews win. A sender rule must never silently dismiss a spam alert.
  const uncertain = prediction.confidence < 0.45 || prediction.matchedTokens < 2;
  const defaultReview = uncertain || ['spam', 'promotional', 'social'].includes(category);
  const needsCheck = alert || category === 'spam';
  const suggested = correction?.decision || (needsCheck ? 'review' : preference ||
    (learned === 'filter' ? 'review' : learned) || (defaultReview ? 'review' : 'keep'));
  const reason = correction ? 'Your feedback' : alert ? 'Potential spam' :
    category === 'spam' ? 'Spam category match' : preference ? 'Sender preference' :
    learned ? 'Based on your last two similar reviews' : uncertain ? 'Limited matching text' : 'Local category model';
  return { ...message, category, confidence: prediction.confidence, matchedTokens: prediction.matchedTokens,
    decision: needsCheck && !correction ? null : decision, suggested, modelCategory: prediction.category,
    alert, reason, evidence: correction ? [] : prediction.evidence };
}
