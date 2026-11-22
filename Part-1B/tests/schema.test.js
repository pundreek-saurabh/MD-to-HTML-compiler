// Unit tests for schema-validator.js (Layer 1) — node:assert/strict
// One test per AC-S invariant. Standalone runner (exits 0/1).

import assert from 'node:assert/strict';
import { validateSchema } from '../.harness/schema-validator.js';

let passed = 0; let failed = 0; const failures = [];
function test(name, fn) {
  try { fn(); console.log(`  ok ${passed+failed+1} - ${name}`); passed++; }
  catch (e) { console.log(`  not ok ${passed+failed+1} - ${name}\n    # ${e.message}`); failures.push(name); failed++; }
}

const VALID = {
  findings: [
    { id: 'F-001', severity: 'high', category: 'security', line: 3,
      message: 'SQL injection detected in query', suggestion: 'Use parameterized queries' }
  ],
  summary: 'One critical security issue found.',
  overall_quality: 'poor'
};

test('AC-S1: valid object passes', () => {
  const r = validateSchema(VALID);
  assert.equal(r.passed, true);
  assert.equal(r.violations.length, 0);
});
test('AC-S1: null input fails', () => {
  const r = validateSchema(null);
  assert.equal(r.passed, false);
});
test('AC-S2: missing findings fails', () => {
  const r = validateSchema({ summary: 'ok', overall_quality: 'good' });
  assert.ok(r.violations.some(v => v.code === 'AC-S2'));
});
test('AC-S2: findings=null fails', () => {
  const r = validateSchema({ ...VALID, findings: null });
  assert.ok(r.violations.some(v => v.code === 'AC-S2'));
});
test('AC-S3: empty summary fails', () => {
  const r = validateSchema({ ...VALID, summary: '' });
  assert.ok(r.violations.some(v => v.code === 'AC-S3'));
});
test('AC-S4: bad overall_quality fails', () => {
  const r = validateSchema({ ...VALID, overall_quality: 'great' });
  assert.ok(r.violations.some(v => v.code === 'AC-S4'));
});
test('AC-S5: bad severity in finding fails', () => {
  const f = { ...VALID.findings[0], severity: 'urgent' };
  const r = validateSchema({ ...VALID, findings: [f] });
  assert.ok(r.violations.some(v => v.code === 'AC-S5'));
});
test('AC-S6: bad category in finding fails', () => {
  const f = { ...VALID.findings[0], category: 'design' };
  const r = validateSchema({ ...VALID, findings: [f] });
  assert.ok(r.violations.some(v => v.code === 'AC-S6'));
});
test('AC-S7: duplicate id fails', () => {
  const f2 = { ...VALID.findings[0], id: 'F-001' };
  const r = validateSchema({ ...VALID, findings: [VALID.findings[0], f2] });
  assert.ok(r.violations.some(v => v.code === 'AC-S7'));
});
test('AC-S8: empty message fails', () => {
  const f = { ...VALID.findings[0], message: '' };
  const r = validateSchema({ ...VALID, findings: [f] });
  assert.ok(r.violations.some(v => v.code === 'AC-S8'));
});
test('AC-S8: message over 300 chars fails', () => {
  const f = { ...VALID.findings[0], message: 'x'.repeat(301) };
  const r = validateSchema({ ...VALID, findings: [f] });
  assert.ok(r.violations.some(v => v.code === 'AC-S8'));
});
test('AC-S9: empty suggestion fails', () => {
  const f = { ...VALID.findings[0], suggestion: '' };
  const r = validateSchema({ ...VALID, findings: [f] });
  assert.ok(r.violations.some(v => v.code === 'AC-S9'));
});
test('AC-S10: extra top-level field fails', () => {
  const r = validateSchema({ ...VALID, extra: 'field' });
  assert.ok(r.violations.some(v => v.code === 'AC-S10'));
});
test('Empty findings array is valid (AC-S2)', () => {
  const r = validateSchema({ findings: [], summary: 'No issues.', overall_quality: 'excellent' });
  assert.equal(r.passed, true);
});

console.log(`\n# tests ${passed+failed}\n# pass  ${passed}\n# fail  ${failed}`);
if (failed > 0) { failures.forEach(f => console.log('  -', f)); process.exit(1); }
else { console.log('\nAll schema tests passed.'); process.exit(0); }
