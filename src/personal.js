import { tokenize } from './model.js';

// A local nearest-neighbour classifier. Only distinct reviewed conversations
// vote. All features and the index are discarded after the scan.
function terms(text) {
  const clean = String(text || '').slice(0,700).normalize('NFKC')
    .replace(/(?:https?:\/\/|www\.)\S+|\S+@\S+|\S*\d\S*/gi,' ');
  return new Set(tokenize(clean).filter(word => /^\p{L}{3,}$/u.test(word)));
}

export function trainPersonal(feedback) {
  const examples = [];
  const index = new Map();
  for (const item of new Map(feedback.map(f => [f.id, f])).values()) {
    if (!item.id || !['keep','filter'].includes(item.decision)) continue;
    const words = terms(item.text);
    if (words.size < 4) continue;
    const position = examples.length;
    examples.push({id:item.id, keep:item.decision === 'keep', words});
    for (const word of words) {
      if (!index.has(word)) index.set(word,[]);
      index.get(word).push(position);
    }
  }
  // Binary term frequency with smoothed inverse document frequency.
  const weights = new Map();
  const weight = count => (1 + Math.log((10 + examples.length) / (10 + count))) ** 2;
  for (const [word, positions] of index) weights.set(word,weight(positions.length));
  const unseen = weight(0);
  function norm(words) {
    let sum = 0;
    for (const word of words) sum += weights.get(word) ?? unseen;
    return Math.sqrt(sum);
  }
  for (const example of examples) example.norm = norm(example.words);
  const unwanted = examples.filter(e => !e.keep).length;

  function match(row) {
    if (unwanted < 2) return 0;
    const words = terms((row.subject || '') + ' ' + (row.snippet || ''));
    if (words.size < 4) return 0;
    const length = norm(words);
    const dots = new Float64Array(examples.length);
    const shared = new Uint16Array(examples.length);
    for (const word of words) {
      for (const position of index.get(word) || []) {
        dots[position] += weights.get(word);
        shared[position]++;
      }
    }
    let count = 0;
    for (const [i, example] of examples.entries()) {
      if (example.id === row.id || shared[i] < 4) continue;
      const similarity = dots[i] / (length * example.norm);
      if (example.keep && similarity >= 0.45) return 0;
      if (!example.keep && similarity >= 0.55) count++;
    }
    return count >= 2 ? count : 0;
  }
  return {unwanted, match};
}
