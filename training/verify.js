// Run from the repository root after prepare.py. No training is performed.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { spamAlert } from '../src/model.js';
const metrics = JSON.parse(readFileSync('training/metrics.json'));
const rows = readFileSync(join(process.argv[2] || 'training/data','rows.jsonl'),'utf8');
const results = {tp:0, fp:0, tn:0, fn:0};
for (const line of rows.trim().split('\n')) {
  const {split,label,text} = JSON.parse(line);
  if (split !== 'test') continue;
  const flag = spamAlert(text);
  const key = label ? (flag ? 'tp' : 'fn') : (flag ? 'fp' : 'tn');
  results[key]++;
}
for (const [k,v] of Object.entries(results)) assert.equal(v,metrics.testMetrics[k]);
assert.equal(Object.values(results).reduce((a,b)=>a+b,0),metrics.test);
console.log('Verified packaged detector', results);
