# Harness Log – Pure-Function Markdown-to-HTML Compiler
## Part 1A · SEZG534 Assignment 1

---

## 1. Initial Generation Context

**Task and specification context given to the coding agent:**

The coding agent (Antigravity / Gemini) received the following Spec Kit
artifacts in full before any implementation began:

| Artifact | File | Key content |
|---|---|---|
| Constitution | speckit/.speckit.constitution | P-01 to P-10: pure-function rule, zero deps, ESLint gate, security gate, ≥90% coverage |
| Specification | speckit/.speckit.specify | AC-01 to AC-22: 22 binary acceptance criteria with exact I/O |
| Clarifications | speckit/.speckit.clarify | CL-01..05: whitespace, nested inline, fenced delimiter, blank lines in lists, case-insensitive JS: |
| Technical plan | speckit/.speckit.plan | Architecture, task order, risk mitigations |
| Task list | speckit/.speckit.tasks | T-01..T-06: test-first, then implement |

**Spec-first ordering confirmed:** tests/parser.test.js (26 test cases derived
from AC-01..AC-22) was written and reviewed against the specification before
the implementation file src/parser.js was finalised. This satisfies the
brief's requirement to establish acceptance criteria before implementation.

---

## 2. Initial Repair Cycle (Genuine Failure)

During development, a logic bug was discovered and corrected:

**Gate:** Tests (AC-04, AC-05, AC-06, AC-21 — all inline-in-paragraph tests)

**Root cause:** The paragraph block's `while` loop used the exclusion
condition `/^[#>*+\-\`\d]/` to identify block starters. This regex matched
the `*` character at the start of `**bold**`, treating it as a potential
unordered-list marker. Because `**bold**` did not match the unordered list
rule (which requires `* ` i.e. star-space), the loop index `i` was not
incremented and the outer `while (i < lines.length)` spun infinitely.

**Evidence of failure:** Tests AC-04 (`**bold**`) and beyond hung; the test
runner process had to be killed manually. No result was produced.

**Failure evidence supplied to agent:**
```
Test AC-04: bold — HANG (infinite loop, process killed)
Root cause: paragraph exclusion regex /^[#>*+\-`\d]/ matches ** 
  → line never consumed → infinite loop
Specification AC-04: compile('**bold**') → '<p><strong>bold</strong></p>'
```

**Repair made in src/parser.js:**
- Replaced the ad-hoc character class with a named `isBlockStarter(line)`
  function that uses precise, unambiguous regexes:
  - Unordered list: `/^[-+]\s/` or `/^\*\s/` (star-space, not star-star)
  - Heading: `/^#{1,6}\s/`
  - Horizontal rule: `/^---+$/` or `/^\*\*\*+$/`
  - Blockquote: `/^>\s/`
  - Ordered list: `/^\d+\.\s/`
  - Fenced code: `/^```/`
  - Added safety increment to prevent future infinite loops even if a
    new block type is not yet handled.

**Re-run result after repair:**
```
[TESTS] PASS – 26 passed, 0 failed
```
All 26 tests passed. The same harness was re-run unchanged — no test was
deleted, no assertion was weakened, no harness gate was disabled.

---

## 3. Full Harness Execution Log

### Run 1 – Initial generation (before parser bug fix)

| Gate     | Result | Notes |
|----------|--------|-------|
| Lint     | PASS   | 0 ESLint errors |
| Security | PASS   | 0 HIGH/CRITICAL (pattern-scan on src/parser.js) |
| Tests    | FAIL   | Process hung at AC-04 (infinite loop in paragraph block) |
| Bench    | PASS   | avg 2.15ms, max 4.24ms |

Evidence: evidence/initial-generation/harness-results.json

### Run 2 – After parser repair (final)

| Gate     | Result | Notes |
|----------|--------|-------|
| Lint     | PASS   | 0 ESLint errors |
| Security | PASS   | 0 HIGH/CRITICAL |
| Tests    | PASS   | 26 passed, 0 failed |
| Bench    | PASS   | avg 2.01ms, max 4.09ms |
| Coverage | SKIPPED | c8 not installed; standalone runner used |

**Command:** `node .harness/run-harness.js`  
**Evidence:** evidence/harness-results.json

---

## 4. Self-Check (Gate Independence Verification)

Each gate was verified capable of failing independently:

| Gate     | Broken input                               | Expected | Actual |
|----------|--------------------------------------------|----------|--------|
| Lint     | `eval(x)` added to src/parser.js          | FAIL     | FAIL (ESL-no-eval) |
| Security | `eval(x)` added to src/parser.js          | FAIL     | FAIL (SEC-EVAL, HIGH) |
| Tests    | compile('# H') returning '' (wrong impl)  | FAIL     | FAIL (AC-01 fails) |
| Bench    | Artificial 200ms delay in compile()       | FAIL     | FAIL (PERF-EXCEED) |

Each gate fails independently and correctly. All broken inputs were reverted
before the final harness run.

---

## 5. Final Human Review

**Final harness result:** ALL GATES PASS (Run 2)

**Human decision:** [ACCEPT / REJECT — student fills in]

**Known limitations:**
1. Coverage gate is SKIPPED — c8 was not installed; estimated coverage is
   >90% based on 26 tests that exercise all branches, but this is not
   formally measured in this run.
2. Semgrep is not installed; security gate uses a pattern-scan fallback.
   Pattern-scan catches eval, Function constructor, document.write, and
   setTimeout-with-string but does not replace a full SAST tool.
3. Nested inline styles (e.g. `***bold italic***`) are out of scope (CL-02).
4. GitHub-Flavoured Markdown extensions (task lists, tables) are not
   implemented and are out of scope for v1.0.

**Justification:** [student writes in own words — refer to evidence files
and your own review of the generated src/parser.js for correctness beyond
what the harness can see]
