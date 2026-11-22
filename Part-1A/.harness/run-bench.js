#!/usr/bin/env node
// Gate 4: Performance benchmark – compile(10000-char MD) < 100 ms (NFR-01)
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '../src/parser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const THRESHOLD_MS = 100;
const RUNS = 10;

function buildLargeMd(chars) {
  const block = '# Heading\n\nSome **bold** and *italic* text.\n\n- item one\n- item two\n\n> blockquote\n\n---\n\n';
  let md = '';
  while (md.length < chars) { md += block; }
  return md.slice(0, chars);
}

function run() {
  mkdirSync(path.join(ROOT, 'evidence'), { recursive: true });
  const md = buildLargeMd(10000);
  const timings = [];
  for (let i = 0; i < RUNS; i++) {
    const t0 = performance.now();
    compile(md);
    timings.push(performance.now() - t0);
  }
  const avg = timings.reduce((a, b) => a + b, 0) / RUNS;
  const max = Math.max(...timings);
  const passed = max < THRESHOLD_MS;

  const report = {
    gate: 'benchmark',
    checkedAt: new Date().toISOString(),
    thresholdMs: THRESHOLD_MS,
    inputChars: md.length,
    runs: RUNS,
    avgMs: Math.round(avg * 1000) / 1000,
    maxMs: Math.round(max * 1000) / 1000,
    passed,
    findings: passed ? [] : [{ code: 'PERF-EXCEED', message: `max=${max.toFixed(2)}ms exceeds ${THRESHOLD_MS}ms threshold` }]
  };

  writeFileSync(path.join(ROOT, 'evidence', 'bench-result.json'), JSON.stringify(report, null, 2));
  console.log(`[BENCH] ${passed ? 'PASS' : 'FAIL'} – avg=${avg.toFixed(2)}ms, max=${max.toFixed(2)}ms (threshold: <${THRESHOLD_MS}ms)`);
  return report;
}

export { run };
if (process.argv[1] && process.argv[1].endsWith('run-bench.js')) run();
