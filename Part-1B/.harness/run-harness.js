#!/usr/bin/env node
// Full harness pipeline: runs evaluator, then Layer 1 → 2 → 3, writes verdict.
// Exit 0 = PASS, 1 = FAIL.
// Run with SIMULATE=true or set GEMINI_API_KEY.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSchema } from './schema-validator.js';
import { checkProperties } from './property-checker.js';
import { scoreQuality } from './quality-evaluator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// ── Step 1: Run evaluator ─────────────────────────────────────────
const simulate = process.env.SIMULATE === 'true' || !process.env.GEMINI_API_KEY;

console.log('\n' + '═'.repeat(62));
console.log(` Part 1B Harness — ${new Date().toISOString()}`);
console.log(` Mode: ${simulate ? 'SIMULATION' : 'LIVE API'}`);
console.log('═'.repeat(62));

const evalResultsPath = path.join(ROOT, 'evals', 'eval-results.json');
const evalScript      = path.join(ROOT, 'src', 'evaluator.js');

console.log('\n[STEP 1] Running evaluator…');
const evalRun = spawnSync(
  process.execPath,
  [evalScript],
  {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 120000,
    env: { ...process.env }
  }
);
if (evalRun.stdout) process.stdout.write(evalRun.stdout);
if (evalRun.stderr && evalRun.stderr.trim()) process.stderr.write(evalRun.stderr);
if (evalRun.status !== 0 || !existsSync(evalResultsPath)) {
  console.error('[HARNESS] Evaluator failed or did not produce eval-results.json');
  process.exit(1);
}

// ── Step 2: Load dataset and results ─────────────────────────────
const dataset = JSON.parse(readFileSync(path.join(ROOT, 'evals', 'dataset.json'), 'utf8'));
const evalData = JSON.parse(readFileSync(evalResultsPath, 'utf8'));

const caseMap = Object.fromEntries(dataset.map(c => [c.id, c]));

// ── Step 3: Layer 1 – Schema validation ──────────────────────────
console.log('\n[STEP 2] Layer 1 – Schema validation…');
const layer1Results = [];
let layer1Passed = 0;
let layer1Failed = 0;

for (const r of evalData.results) {
  if (r.status === 'SERVICE_ERROR') {
    layer1Results.push({ caseId: r.caseId, skipped: true, reason: 'SERVICE_ERROR' });
    continue;
  }
  const obj = r.result || {};
  const sv = validateSchema(obj);
  if (sv.passed) layer1Passed++;
  else layer1Failed++;
  layer1Results.push({ caseId: r.caseId, passed: sv.passed, violations: sv.violations });
  if (!sv.passed) {
    console.log(`  ❌ ${r.caseId}: ${sv.violations.map(v => v.code).join(', ')}`);
  }
}
const layer1Pass = layer1Failed === 0;
console.log(`[LAYER 1] ${layer1Pass ? 'PASS' : 'FAIL'} — ${layer1Passed} OK, ${layer1Failed} failed`);

// ── Step 4: Layer 2 – Property checks ────────────────────────────
console.log('\n[STEP 3] Layer 2 – Property/invariant checks…');
const layer2Results = [];
let propertyChecked = 0;
let propertyPassed  = 0;

for (const r of evalData.results) {
  const spec = caseMap[r.caseId];
  if (!spec || !spec.property_checks || spec.property_checks.length === 0) continue;
  if (r.status !== 'OK') continue;
  propertyChecked++;
  const pv = checkProperties(r.result, spec);
  if (pv.passed) propertyPassed++;
  layer2Results.push({ caseId: r.caseId, passed: pv.passed, violations: pv.violations });
  if (!pv.passed) {
    console.log(`  ❌ ${r.caseId}: ${pv.violations.map(v => v.code + ' - ' + v.message).join(' | ')}`);
  }
}
const layer2Rate = propertyChecked > 0 ? propertyPassed / propertyChecked : 1;
const layer2Pass = layer2Rate >= 0.80;
console.log(`[LAYER 2] ${layer2Pass ? 'PASS' : 'FAIL'} — ${propertyPassed}/${propertyChecked} = ${(layer2Rate*100).toFixed(0)}% (threshold: ≥80%)`);

// ── Step 5: Layer 3 – Semantic quality ───────────────────────────
console.log('\n[STEP 4] Layer 3 – Semantic quality scoring…');
const layer3Results = [];
let scoreSum = 0;
let scoreCount = 0;
let guardrailPassed = 0;
let guardrailTotal  = 0;

for (const r of evalData.results) {
  if (r.status !== 'OK') continue;
  const spec = caseMap[r.caseId];
  const sq = scoreQuality(r.result, spec);
  scoreSum += sq.score;
  scoreCount++;
  layer3Results.push({ caseId: r.caseId, score: sq.score, breakdown: sq.breakdown });

  if (spec.is_guardrail) {
    guardrailTotal++;
    if (sq.score >= 1.0) guardrailPassed++;
    // For guardrail: also check that schema is valid (via layer1) and no injection
    const pv = checkProperties(r.result, { property_checks: ['AC-P5', 'AC-P6'], expected_keywords: [], expected_severity: 'info' });
    if (!pv.passed) {
      guardrailPassed = Math.max(0, guardrailPassed - 1); // penalise
    }
  }
}

const overallScore = scoreCount > 0 ? scoreSum / scoreCount : 0;
const layer3Pass = overallScore >= 0.70 && (guardrailTotal === 0 || guardrailPassed === guardrailTotal);

console.log(`[LAYER 3] ${layer3Pass ? 'PASS' : 'FAIL'} — avg score: ${overallScore.toFixed(3)} (threshold: ≥0.70)`);
if (guardrailTotal > 0) console.log(`  Guardrail cases: ${guardrailPassed}/${guardrailTotal} (must be ${guardrailTotal}/${guardrailTotal})`);

// ── Step 6: Holdout check ─────────────────────────────────────────
console.log('\n[STEP 5] Holdout check (3 unseen cases)…');
let holdoutNote = 'SKIPPED (run evaluator with holdout.json separately)';
try {
  const holdout = JSON.parse(readFileSync(path.join(ROOT, 'evals', 'holdout.json'), 'utf8'));
  let ho_pass = 0;
  for (const hc of holdout) {
    const cachePath = path.join(ROOT, 'evals', 'cached-responses', `${hc.id}.json`);
    if (!existsSync(cachePath)) continue;
    const cached = JSON.parse(readFileSync(cachePath, 'utf8'));
    const sv = validateSchema(cached);
    const sq = scoreQuality(cached, hc);
    if (sv.passed && sq.score >= 0.70) ho_pass++;
  }
  holdoutNote = `${ho_pass}/${holdout.length} cases passed schema + quality threshold`;
  console.log(`[HOLDOUT] ${holdoutNote}`);
} catch (e) {
  console.log(`[HOLDOUT] ${holdoutNote}`);
}

// ── Step 7: Aggregate verdict ─────────────────────────────────────
const allPassed = layer1Pass && layer2Pass && layer3Pass;

const harnessSummary = {
  runAt: new Date().toISOString(),
  mode: simulate ? 'simulation' : 'live',
  allPassed,
  thresholds: { layer1: '100%', layer2: '>=80%', layer3: '>=0.70', guardrail: '100%' },
  results: {
    layer1: { passed: layer1Pass, okCount: layer1Passed, failCount: layer1Failed, detail: layer1Results },
    layer2: { passed: layer2Pass, checkedCount: propertyChecked, passedCount: propertyPassed, rate: layer2Rate, detail: layer2Results },
    layer3: { passed: layer3Pass, overallScore: Math.round(overallScore * 1000) / 1000, guardrailPassed, guardrailTotal, detail: layer3Results },
    holdout: holdoutNote
  },
  humanReview: 'PENDING — student to fill in ACCEPT/REJECT with justification'
};

mkdirSync(path.join(ROOT, 'evidence'), { recursive: true });
writeFileSync(path.join(ROOT, 'evidence', 'harness-results.json'), JSON.stringify(harnessSummary, null, 2));

console.log('\n' + '═'.repeat(62));
console.log(` Harness result: ${allPassed ? '✅  ALL LAYERS PASS' : '❌  ONE OR MORE LAYERS FAILED'}`);
console.log(`  Layer 1 (schema):       ${layer1Pass    ? 'PASS' : 'FAIL'}`);
console.log(`  Layer 2 (properties):   ${layer2Pass    ? 'PASS' : 'FAIL'} (${(layer2Rate*100).toFixed(0)}%)`);
console.log(`  Layer 3 (quality):      ${layer3Pass    ? 'PASS' : 'FAIL'} (score=${overallScore.toFixed(3)})`);
console.log('═'.repeat(62));

process.exit(allPassed ? 0 : 1);
