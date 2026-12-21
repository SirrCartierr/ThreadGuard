// Shared by the offline trainer and the extension. Only numeric weights ship.
export const DIMENSIONS = 32768;
function indexOfFeature(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  }
  return (hash ^ (hash >>> 16)) & (DIMENSIONS - 1);
}

export function vectorize(text) {
  const values = new Map();
  function add(feature, weight) {
    const index = indexOfFeature(feature);
    values.set(index, (values.get(index) || 0) + weight);
  }
  const clean = String(text || '').slice(0, 641).normalize('NFKC').toLowerCase()
    .replace(/https?:\/\/\S+|www\.\S+/g, ' urltoken ')
    .replace(/\S+@\S+\.\S+/g, ' addresstoken ')
    .replace(/\d+/g, '0');
  const words = clean.match(/[\p{L}0]+|[!$%?£€]+/gu) || [];
  for (const word of words) {
    add('w:' + word, 2);
    const padded = '^' + word + '$';
    for (let i = 0; i <= padded.length - 3; i++) add('c:' + padded.slice(i, i + 3), 1);
  }
  let norm = 0;
  for (const [key, count] of values) {
    const weight = Math.log1p(count);
    values.set(key, weight);
    norm += weight * weight;
  }
  const keys = Uint16Array.from(values.keys());
  const weights = Float64Array.from(values.values(), v => v / Math.sqrt(norm));
  return {keys, weights, size: words.length};
}

export function predictVector(model, vector) {
  let sum = model.bias;
  for (let i = 0; i < vector.keys.length; i++) {
    sum += model.coefficients[vector.keys[i]] * vector.weights[i];
  }
  return 1 / (1 + Math.exp(-sum));
}

export function decodeWeights(data) {
  const bytes = atob(data.bytes);
  if (bytes.length !== DIMENSIONS) throw new Error('Incomplete ThreadGuard model');
  return {
    bias: data.bias,
    coefficients: Float64Array.from(bytes, byte => (byte.charCodeAt(0) - 128) * data.scale)
  };
}

// A short, context-free subject can resemble old spam. Use a higher bar there.
export function spamScore(model, vector) {
  if (vector.size < 4) return 0;
  const score = predictVector(model, vector);
  return vector.size < 16 && score < 0.995 ? 0 : score;
}
