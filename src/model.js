export const CATEGORIES = ['important', 'transactional', 'promotional', 'social', 'spam', 'other'];

// Small, synthetic examples make the first run useful without sharing mail.
// They are starting points for a prototype, not a validated production corpus.
const SEEDS = {
  important: [
    'Meeting with the project team tomorrow agenda and notes', 'University lecture timetable updated for next semester',
    'Your supervisor sent feedback on the assignment', 'Interview invitation for the software engineering internship',
    'Please review the project report before our meeting', 'Personal message from a friend about dinner plans',
    'Appointment reminder from your clinic doctor', 'Important notice from student administration',
    'Team discussion about the deadline and next steps', 'Your lecturer shared the exam schedule'
  ],
  transactional: [
    'Payment receipt for your order invoice', 'Your package has shipped tracking delivery',
    'Your verification code for signing in', 'Bank transfer confirmation transaction receipt',
    'Order confirmed purchase total and shipping address', 'Your refund has been processed',
    'Security alert new sign in to your account', 'Your booking confirmation and reservation details',
    'Invoice payment received thank you for your purchase', 'Reset your password using this verification link'
  ],
  promotional: [
    'Flash sale today save 50 percent on selected products', 'Exclusive discount coupon shop the latest offers',
    'Your weekly deals newsletter special promotion', 'Limited time offer free shipping sale ends tonight',
    'New arrivals shop our collection and save', 'Weekend sale promo code for your next purchase',
    'Marketing newsletter discover our latest products', 'Claim your member discount and exclusive deals',
    'Black Friday offers save on selected items', 'Weekly digest newsletter product updates and offers'
  ],
  social: [
    'Someone liked your post and commented on your photo', 'You have a new follower on social media',
    'Your friend mentioned you in a post', 'New connection request on your social profile',
    'See notifications from your friends and messages', 'Someone reacted to your update',
    'Your weekly social activity digest', 'People you may know follow their profiles',
    'New comment on your shared photo', 'Your post received new likes and reactions'
  ],
  spam: [
    'You won a cash prize claim your reward now', 'Urgent lottery winner send your details to collect',
    'Guaranteed crypto profits double your money investment', 'Unclaimed inheritance transfer funds immediately',
    'Click now to claim your free cash reward', 'You have been selected for a secret prize',
    'Urgent wealthy beneficiary release funds with fee', 'Risk free investment guaranteed returns act now',
    'Lottery jackpot winner claim prize before expiry', 'Suspicious prize claim send bank details now'
  ],
  other: [
    'Document archive reference for the monthly bulletin', 'Community bulletin issue and general announcements',
    'Information about the public event programme', 'General update to the service documentation',
    'Notes from the community discussion forum', 'Monthly community bulletin and announcements',
    'Public notice about opening hours', 'Information about the organization annual report',
    'General service update and information', 'Event programme and venue information'
  ]
};

const STOP = new Set('the a an and or for to of in on your you is it with from this that be are our we at by as has have will'.split(' '));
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
  return { category: tokens.length ? best.category : 'other', confidence: tokens.length ? confidence : 0, matchedTokens: tokens.length };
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
  const preference = Object.hasOwn(preferences, key) ? preferences[key] : null;
  const category = correction?.category || prediction.category;
  const decision = correction?.decision || preference || null;
  const related = !decision && feedback.filter(item => item.sender === key && item.category === category);
  const latest = related && related.at(-1)?.decision;
  const learned = latest && related.length >= 2 && related.slice(-2).every(item => item.decision === latest) ? latest : null;
  const suggested = decision || (learned === 'filter' ? 'review' : learned) || (prediction.confidence < 0.45 || ['spam', 'promotional', 'social'].includes(category) ? 'review' : 'keep');
  return { ...message, category, confidence: prediction.confidence, matchedTokens: prediction.matchedTokens,
    decision, suggested, modelCategory: prediction.category, reason: correction ? 'Your feedback' : preference ? 'Sender preference' : learned ? 'Based on your last two similar reviews' : 'Local model prediction' };
}
