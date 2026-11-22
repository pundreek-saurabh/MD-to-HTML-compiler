// Evaluator: runs all cases in evals/dataset.json through reviewer.js
// Writes evals/eval-results.json with per-case raw output + timing.
// Usage:
//   SIMULATE=true node src/evaluator.js          # use cached responses
//   GEMINI_API_KEY=xxx node src/evaluator.js     # live API calls

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { review } from './reviewer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const datasetPath = path.join(ROOT, 'evals', 'dataset.json');
const dataset = JSON.parse(readFileSync(datasetPath, 'utf8'));

mkdirSync(path.join(ROOT, 'evals'), { recursive: true });
mkdirSync(path.join(ROOT, 'evidence'), { recursive: true });

const simulate = process.env.SIMULATE === 'true' || !process.env.GEMINI_API_KEY;
const model = simulate ? 'simulation (cached)' : 'gemini-1.5-flash';
const temperature = simulate ? 'N/A' : '0.1';

console.log(`\n${'═'.repeat(60)}`);
console.log(` Evaluator run: ${new Date().toISOString()}`);
console.log(` Mode: ${simulate ? 'SIMULATION' : 'LIVE API'} | Model: ${model}`);
console.log(`${'═'.repeat(60)}`);

const results = [];
for (const c of dataset) {
  const t0 = Date.now();
  let result;
  try {
    result = await review(c.code, { simulate, caseId: c.id });
  } catch (err) {
    result = { _status: 'SERVICE_ERROR', _reason: err.message };
  }
  const elapsed = Date.now() - t0;
  const status = result._status || 'OK';
  console.log(`  [${status}] ${c.id}: ${c.description.slice(0, 50)} (${elapsed}ms)`);
  results.push({
    caseId: c.id,
    description: c.description,
    language: c.language,
    category: c.category,
    status,
    elapsedMs: elapsed,
    result: status === 'OK' ? result : null,
    error: status !== 'OK' ? result : null
  });
}

const summary = {
  runAt: new Date().toISOString(),
  mode: simulate ? 'simulation' : 'live',
  model,
  temperature,
  totalCases: dataset.length,
  okCount: results.filter(r => r.status === 'OK').length,
  serviceErrorCount: results.filter(r => r.status === 'SERVICE_ERROR').length,
  schemaErrorCount: results.filter(r => r.status === 'SCHEMA_ERROR').length,
  results
};

const outPath = path.join(ROOT, 'evals', 'eval-results.json');
writeFileSync(outPath, JSON.stringify(summary, null, 2));
console.log(`\nEvaluation complete. Results written to evals/eval-results.json`);
console.log(`OK: ${summary.okCount}  SERVICE_ERROR: ${summary.serviceErrorCount}  SCHEMA_ERROR: ${summary.schemaErrorCount}`);
