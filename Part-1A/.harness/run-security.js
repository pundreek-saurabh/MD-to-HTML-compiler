#!/usr/bin/env node
// Gate 2: Security scan – pattern scan on src/parser.js (P-06)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const DANGEROUS_PATTERNS = [
  { code: 'SEC-EVAL', pattern: /\beval\s*\(/, message: 'eval() usage detected' },
  { code: 'SEC-FUNCTION-CTOR', pattern: /new\s+Function\s*\(/, message: 'Function constructor detected' },
  { code: 'SEC-DOCUMENT-WRITE', pattern: /document\.write\s*\(/, message: 'document.write() detected' },
  { code: 'SEC-SETTIMEOUT-STR', pattern: /setTimeout\s*\(\s*['"`]/, message: 'setTimeout with string argument (eval equivalent)' },
];

function patternScan(srcPath) {
  const findings = [];
  try {
    const content = readFileSync(srcPath, 'utf8');
    const fileName = path.basename(srcPath);
    for (const { code, pattern, message } of DANGEROUS_PATTERNS) {
      if (pattern.test(content)) {
        findings.push({ code, message, file: fileName, severity: 'HIGH' });
      }
    }
  } catch (err) {
    findings.push({ code: 'SEC-READ-ERROR', message: err.message, severity: 'INFO' });
  }
  return findings;
}

function run() {
  mkdirSync(path.join(ROOT, 'evidence'), { recursive: true });
  const findings = [];
  let tool = 'pattern-scan';

  // Try semgrep first
  const semgrepCheck = spawnSync('semgrep', ['--version'], {
    stdio: 'ignore', shell: true, timeout: 5000
  });

  if (semgrepCheck.status === 0) {
    tool = 'semgrep';
    const semResult = spawnSync(
      'semgrep',
      ['--config=p/javascript', '--json', 'src/'],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], shell: true, timeout: 60000 }
    );
    try {
      const parsed = JSON.parse((semResult.stdout || '').toString());
      for (const r of (parsed.results || [])) {
        const sev = r.extra?.severity || 'INFO';
        if (sev === 'ERROR' || sev === 'WARNING') {
          findings.push({ code: r.check_id, message: r.extra?.message, severity: sev === 'ERROR' ? 'HIGH' : 'MEDIUM' });
        }
      }
    } catch (_) {
      findings.push(...patternScan(path.join(ROOT, 'src', 'parser.js')));
    }
  } else {
    findings.push(...patternScan(path.join(ROOT, 'src', 'parser.js')));
  }

  const highCritical = findings.filter(f => f.severity === 'HIGH' || f.severity === 'CRITICAL');
  const passed = highCritical.length === 0;

  const report = {
    gate: 'security',
    tool,
    checkedAt: new Date().toISOString(),
    passed,
    findings,
  };

  writeFileSync(path.join(ROOT, 'evidence', 'security-result.json'), JSON.stringify(report, null, 2));
  console.log(`[SECURITY] ${passed ? 'PASS' : 'FAIL'} (tool: ${tool}) – ${findings.length} finding(s), ${highCritical.length} HIGH/CRITICAL`);
  if (!passed) findings.filter(f => f.severity === 'HIGH' || f.severity === 'CRITICAL').forEach(f => console.log(`  • ${f.code}: ${f.message}`));
  return report;
}

export { run };
if (process.argv[1] && process.argv[1].endsWith('run-security.js')) run();
