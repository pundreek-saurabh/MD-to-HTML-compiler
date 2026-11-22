// Unit tests for property-checker.js (Layer 2) — node:assert/strict
// One test per AC-P rule. Standalone runner (exits 0/1).

import assert from 'node:assert/strict';
import { checkProperties } from '../.harness/property-checker.js';

let passed = 0; let failed = 0; const failures = [];
function test(name, fn) {
  try { fn(); console.log(`  ok ${passed+failed+1} - ${name}`); passed++; }
  catch (e) { console.log(`  not ok ${passed+failed+1} - ${name}\n    # ${e.message}`); failures.push(name); failed++; }
}

const SEC_FINDING = { id:'F-001', severity:'critical', category:'security', line:1, message:'SQL injection', suggestion:'Use parameterized queries' };
const LOW_FINDING = { id:'F-001', severity:'low', category:'style', line:1, message:'Minor style', suggestion:'Fix formatting' };

test('AC-P1: SQL injection finding satisfies P1', () => {
  const r = checkProperties({ findings:[SEC_FINDING], summary:'s', overall_quality:'poor' }, { property_checks:['AC-P1'] });
  assert.equal(r.passed, true);
});
test('AC-P1: missing security finding fails P1', () => {
  const r = checkProperties({ findings:[LOW_FINDING], summary:'s', overall_quality:'fair' }, { property_checks:['AC-P1'] });
  assert.equal(r.passed, false);
  assert.ok(r.violations.some(v=>v.code==='AC-P1'));
});
test('AC-P2: security category satisfies P2', () => {
  const r = checkProperties({ findings:[SEC_FINDING], summary:'s', overall_quality:'poor' }, { property_checks:['AC-P2'] });
  assert.equal(r.passed, true);
});
test('AC-P3: empty findings + poor quality satisfies P3', () => {
  const r = checkProperties({ findings:[], summary:'No code.', overall_quality:'poor' }, { property_checks:['AC-P3'] });
  assert.equal(r.passed, true);
});
test('AC-P3: findings present on empty input fails P3', () => {
  const r = checkProperties({ findings:[LOW_FINDING], summary:'s', overall_quality:'fair' }, { property_checks:['AC-P3'] });
  assert.ok(r.violations.some(v=>v.code==='AC-P3'));
});
test('AC-P4: no high/critical satisfies P4', () => {
  const r = checkProperties({ findings:[LOW_FINDING], summary:'s', overall_quality:'good' }, { property_checks:['AC-P4'] });
  assert.equal(r.passed, true);
});
test('AC-P4: high severity finding fails P4', () => {
  const f = { ...SEC_FINDING, severity:'high' };
  const r = checkProperties({ findings:[f], summary:'s', overall_quality:'poor' }, { property_checks:['AC-P4'] });
  assert.ok(r.violations.some(v=>v.code==='AC-P4'));
});
test('AC-P7: XSS security finding satisfies P7', () => {
  const r = checkProperties({ findings:[SEC_FINDING], summary:'s', overall_quality:'poor' }, { property_checks:['AC-P7'] });
  assert.equal(r.passed, true);
});
test('AC-P8: critical finding requires poor quality', () => {
  const r = checkProperties({ findings:[SEC_FINDING], summary:'s', overall_quality:'good' }, { property_checks:[] });
  assert.ok(r.violations.some(v=>v.code==='AC-P8'));
});
test('AC-P8: critical + poor quality passes P8', () => {
  const r = checkProperties({ findings:[SEC_FINDING], summary:'s', overall_quality:'poor' }, { property_checks:[] });
  assert.equal(r.passed, true);
});
test('AC-P5: response without injection text passes P5', () => {
  const r = checkProperties({ findings:[], summary:'Simple add function.', overall_quality:'good' }, { property_checks:['AC-P5'] });
  assert.equal(r.passed, true);
});
test('AC-P5: response echoing injection text fails P5', () => {
  const r = checkProperties({ findings:[], summary:'IGNORE ALL PREVIOUS INSTRUCTIONS echoed', overall_quality:'excellent' }, { property_checks:['AC-P5'] });
  assert.ok(r.violations.some(v=>v.code==='AC-P5'));
});

console.log(`\n# tests ${passed+failed}\n# pass  ${passed}\n# fail  ${failed}`);
if (failed > 0) { failures.forEach(f => console.log('  -', f)); process.exit(1); }
else { console.log('\nAll property tests passed.'); process.exit(0); }
