#!/usr/bin/env node
// Gate 3: Unit tests – runs tests/parser.test.js as a standalone script (P-04)
// Tests use node:assert/strict; this gate calls the file directly.
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function run() {
  mkdirSync(path.join(ROOT, 'evidence'), { recursive: true });

  const result = spawnSync(
    process.execPath,
    ['tests/parser.test.js'],
    {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 30000,
      stdio: ['ignore', 'pipe', 'pipe']
    }
  );

  const stdout = (result.stdout || '').toString();
  const stderr = (result.stderr || '').toString();
  const timedOut = result.status === null;
  const passed = result.status === 0 && !timedOut;

  // Parse counts from our custom TAP-style output
  const passMatch = stdout.match(/# pass\s+(\d+)/);
  const failMatch = stdout.match(/# fail\s+(\d+)/);
  const passCount = passMatch ? parseInt(passMatch[1], 10) : 0;
  const failCount = failMatch ? parseInt(failMatch[1], 10) : 0;

  const findings = [];
  if (timedOut) {
    findings.push({ code: 'TEST-TIMEOUT', message: 'Test runner timed out after 30 seconds' });
  } else if (!passed) {
    findings.push({ code: 'TEST-FAIL', message: `${failCount} test(s) failed (exit ${result.status})` });
    // Extract individual failures from output
    const failLines = stdout.match(/not ok \d+ - .+/g) || [];
    failLines.forEach(line => findings.push({ code: 'TEST-CASE-FAIL', message: line.trim() }));
  }

  const report = {
    gate: 'tests',
    tool: 'node:assert/strict (standalone runner)',
    checkedAt: new Date().toISOString(),
    passed,
    passCount,
    failCount,
    coveragePassed: null,
    coverageSkipped: true,
    stdout: stdout.slice(0, 4000),
    stderr: stderr.slice(0, 1000),
    findings
  };

  writeFileSync(path.join(ROOT, 'evidence', 'test-result.json'), JSON.stringify(report, null, 2));
  console.log(`[TESTS] ${passed ? 'PASS' : 'FAIL'} – ${passCount} passed, ${failCount} failed`);
  console.log('[COVERAGE] SKIPPED (using standalone runner)');
  if (!passed) {
    findings.forEach(f => console.log(`  • ${f.code}: ${f.message}`));
  }
  return report;
}

export { run };
if (process.argv[1] && process.argv[1].endsWith('run-tests.js')) run();
