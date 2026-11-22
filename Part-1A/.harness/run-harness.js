#!/usr/bin/env node
// Harness orchestrator: lint → security → tests → bench
// Writes evidence/harness-results.json with aggregated result.
// Exit code: 0 = all gates PASS, 1 = any gate FAIL.

import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run as runLint } from './run-lint.js';
import { run as runSecurity } from './run-security.js';
import { run as runTests } from './run-tests.js';
import { run as runBench } from './run-bench.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

console.log('═══════════════════════════════════════════════════════════');
console.log(' Harness run:', new Date().toISOString());
console.log('═══════════════════════════════════════════════════════════');

mkdirSync(path.join(ROOT, 'evidence'), { recursive: true });

const lint     = runLint();
const security = runSecurity();
const tests    = runTests();
const bench    = runBench();

const allPassed = lint.passed && security.passed && tests.passed && bench.passed;

const summary = {
  runAt: new Date().toISOString(),
  allPassed,
  gates: {
    lint:     { passed: lint.passed,     findingsCount: lint.findings.length },
    security: { passed: security.passed, findingsCount: security.findings.length, tool: security.tool },
    tests:    { passed: tests.passed,    passCount: tests.passCount, failCount: tests.failCount },
    bench:    { passed: bench.passed,    avgMs: bench.avgMs, maxMs: bench.maxMs },
  },
  humanReview: 'PENDING – student to fill in after reviewing results'
};

writeFileSync(path.join(ROOT, 'evidence', 'harness-results.json'), JSON.stringify(summary, null, 2));

console.log('═══════════════════════════════════════════════════════════');
console.log(` Harness result: ${allPassed ? '\u2705  ALL GATES PASS' : '\u274C  ONE OR MORE GATES FAILED'}`);
console.log('  lint:     ', lint.passed     ? 'PASS' : 'FAIL');
console.log('  security: ', security.passed ? 'PASS' : 'FAIL');
console.log('  tests:    ', tests.passed    ? 'PASS' : 'FAIL');
console.log('  bench:    ', bench.passed    ? 'PASS' : 'FAIL');
console.log('═══════════════════════════════════════════════════════════');

process.exit(allPassed ? 0 : 1);
