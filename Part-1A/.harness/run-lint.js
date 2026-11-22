#!/usr/bin/env node
// Gate 1: ESLint – must pass with zero violations (P-05)
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function run() {
  mkdirSync(path.join(ROOT, 'evidence'), { recursive: true });

  const result = spawnSync(
    'npx',
    ['eslint', 'src/', '--format=json'],
    { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], shell: true, timeout: 30000 }
  );

  let passed = false;
  const findings = [];
  const stdout = (result.stdout || '').toString();
  const stderr = (result.stderr || '').toString();

  try {
    const results = JSON.parse(stdout);
    const totalErrors = results.reduce((s, f) => s + f.errorCount, 0);
    const totalWarnings = results.reduce((s, f) => s + f.warningCount, 0);
    if (totalErrors === 0) {
      passed = true;
    }
    for (const file of results) {
      for (const msg of file.messages) {
        if (msg.severity === 2) {
          findings.push({ code: `ESL-${msg.ruleId || 'UNKNOWN'}`, message: msg.message, file: path.basename(file.filePath), line: msg.line });
        }
      }
    }
    if (totalWarnings > 0) {
      findings.push({ code: 'LINT-WARNINGS', message: `${totalWarnings} ESLint warning(s) – not blocking` });
    }
  } catch (_) {
    findings.push({ code: 'LINT-CRASH', message: stderr.slice(0, 500) || 'Could not parse ESLint output' });
  }

  const report = {
    gate: 'lint',
    tool: 'eslint',
    checkedAt: new Date().toISOString(),
    passed,
    findings,
    stdout: stdout.slice(0, 2000),
    stderr: stderr.slice(0, 500)
  };

  writeFileSync(path.join(ROOT, 'evidence', 'lint-result.json'), JSON.stringify(report, null, 2));
  console.log(`[LINT] ${passed ? 'PASS' : 'FAIL'} – ${findings.filter(f => f.code !== 'LINT-WARNINGS').length} error(s)`);
  if (!passed) findings.forEach(f => console.log(`  • ${f.code}: ${f.message}`));
  return report;
}

export { run };
if (process.argv[1] && process.argv[1].endsWith('run-lint.js')) run();
