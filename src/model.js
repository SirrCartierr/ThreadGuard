import { phishingSignals } from './phishing.js';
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

// Prefer the address Gmail appended to a display name, even if that name
// contains another address. Display names alone cannot create category rules.
const addressPattern = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/u;
export function senderKey(sender) {
  const value = String(sender || '').trim().toLowerCase();
  return value.match(/<([^<>]+)>$/)?.[1].trim() || value;
}

export const RULE_CATEGORIES = ['promotional', 'social'];
export function ruleAddress(message) {
  const key = senderKey(message.sender);
  return message.hasAddress !== false && addressPattern.test(key) ? key : null;
}

// Check subject lines separately so a coupon in the footer cannot, by itself,
// turn a receipt into an offer. These phrases never authenticate the sender.
const receiptSubjects = [
  /\bpayment (?:receipt|confirmation|received|confirmed|successful)\b/i,
  /\b(?:order|transfer) confirmation\b/i,
  /\border(?: #?[\d-]+)? (?:(?:has (?:been )?|is )?(?:confirmed|shipped|delivered|out for delivery|on its way))\b/i,
  /\b(?:your receipt|receipt (?:for|from)|your invoice is ready)\b/i,
  /\b(?:resit (?:bayaran|pembayaran|pembelian)|pengesahan (?:pesanan|bayaran|pembayaran))\b/i,
  /\b(?:pesanan|pembayaran)(?: anda)? (?:telah |sudah )?(?:diterima|berjaya|dihantar|disahkan)\b/i
];
const security = /\b(?:verification code|one[- ]time (?:passcode|password|code)|security alert|(?:new|unusual) sign[- ]in|kod (?:pengesahan|keselamatan)|amaran keselamatan|otp)\b/i;

export function analyzeMessage(message, model, preferences = {}, feedback = [], rules = []) {
  const text = `${message.subject || ''} ${message.snippet || ''}`;
  const prediction = classify(text, model);
  const key = senderKey(message.sender);
  const address = ruleAddress(message);
  const warnings = phishingSignals(message, address);
  // A Gmail thread can gain a new reply while retaining its thread ID.
  // A decision on an earlier preview must not resolve a new warning.
  const correction = feedback.find(f => f.id === message.id &&
    (f.text === undefined || (f.sender === key && f.subject === message.subject && f.text === text.slice(0, 700))) &&
    (warnings.length ? f.reviewedSender === message.sender : !f.reviewedSender));
  const alert = spamAlert(text);
  const spam = prediction.category === 'spam';
  const sensitive = security.test(message.subject);
  const isReceipt = receiptSubjects.some(pattern => pattern.test(message.subject));
  const context = sensitive ? 'important' : isReceipt ? 'transactional' : null;
  const category = correction?.category || (spam ? 'spam' : context || prediction.category);
  const uncertain = prediction.confidence < 0.45 || prediction.matchedTokens < 2;
  const ruleCategories = address && !warnings.length && !alert && !spam && !context ? RULE_CATEGORIES : [];
  let decision = null;
  let suggested = 'review';
  let reason;
  if (correction) {
    decision = suggested = correction.decision;
    reason = 'Your feedback';
  } else if (warnings.length) {
    reason = 'Possible phishing';
  } else if (alert || spam) {
    reason = alert ? 'Potential spam' : 'Spam category match';
  } else if (sensitive) {
    reason = 'Security-related subject · verify the sender';
  } else if (isReceipt) {
    suggested = 'keep';
    reason = 'Payment or order update in subject';
  } else if (uncertain) {
    reason = 'Limited matching text';
  } else {
    const rule = ruleCategories.includes(category) &&
      rules.find(r => r.sender === address && r.category === category);
    const choice = Object.hasOwn(preferences, key) ? preferences[key] : null;
    const protect = ['important','transactional'].includes(category);
    const preference = choice === 'filter' && protect ? null : choice;
    if (rule || preference) {
      decision = suggested = rule ? rule.decision : preference;
      reason = rule ? 'Your ' + category + ' rule for this sender' : 'Sender preference';
    } else {
      const last = feedback.filter(f => f.id !== message.id && f.sender === key && f.category === category).slice(-2);
      const learned = last.length === 2 && last[0].decision === last[1].decision && last[0].decision;
      const needsReview = learned ? learned === 'filter' : ['promotional','social'].includes(category);
      suggested = needsReview ? 'review' : 'keep';
      reason = learned ? 'Based on your last two similar reviews' : 'Local category model';
    }
  }
  return { ...message, category, confidence: prediction.confidence, matchedTokens: prediction.matchedTokens,
    decision, suggested, modelCategory: prediction.category, alert, warnings, reason, ruleCategories,
    evidence: correction || category !== prediction.category ? [] : prediction.evidence };
}
