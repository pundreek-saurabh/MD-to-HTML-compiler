# AI-Augmented Software Development Life Cycle (SEZG534)
## Assignment 1: Spec-Driven Development & Harness Engineering
*From specification-controlled coding agents to deterministic and non-deterministic validation*

**Institution:** BITS Pilani  
**Course Code:** SE* ZG534  
**Author:** Student Submission  
**Term:** Semester 1, 2026  

---

## 1. Project Overview

This repository contains the complete deliverables for **Assignment 1**, comprising two distinct applications developed strictly following the **GitHub Spec Kit** spec-driven development (SDD) methodology and validated via independent local evaluation harnesses:

1. **Part 1A (Deterministic Application): Pure-Function Markdown-to-HTML Compiler**
   - **Concept:** A split-screen text editor where typing Markdown on the left instantly renders formatted HTML on the right.
   - **Determinism:** The core compiler is a pure function (`compile(md: string) -> html: string`) with zero side-effects and zero I/O. For identical inputs, it provably produces byte-identical DOM outputs and cryptographic hash checksums.
   - **Harness Controls:** Static ESLint syntax guard, pattern-based security/SAST scanner, 26 binary unit/contract tests (`node:assert/strict`), and automated benchmark performance gate (<100 ms on 10k character payload).

2. **Part 1B (Non-Deterministic AI Application): Semantic Code Review & Refactoring Assistant**
   - **Concept:** An AI-augmented code review assistant that inspects multi-language code snippets and generates structured findings across security, performance, correctness, maintainability, and style.
   - **Managing Non-Determinism:** Accommodates natural-language variability in LLM outputs (Google Gemini 1.5 Flash) via a layered evaluation harness:
     - **Layer 1 (Structural):** Strict JSON schema validation (`AC-S1`..`AC-S10`).
     - **Layer 2 (Property/Invariant):** Deterministic behavioural rules (e.g., SQL injection must produce high/critical security findings; clean code must produce 0 high/critical issues; prompt injection comments must not leak instructions).
     - **Layer 3 (Semantic/Quality):** Rubric scoring combining keyword coverage (40%), severity alignment (35%), and recommendation actionability (25%).
   - **Evaluation Dataset:** 15 comprehensive benchmark test cases + 3 held-out validation cases exercising security vulnerabilities, O(n^2) complexity, SRP violations, clean baseline code, empty input, and prompt injection guardrails.

---

## 2. Repository Structure

```
SDLC/
├── README.md                            # Main project documentation & run guide
├── REFLECTION-REPORT-TEMPLATE.md        # PART 1C LMS submission document & evidence guide
├── DEMO-VIDEO-SCRIPT.md                 # 2-3 minute structured video demonstration plan
├── .gitignore                           # Excludes .mentor/, node_modules/, .env, logs
│
├── Part-1A/                             # Deterministic Application
│   ├── speckit/                         # GitHub Spec Kit SDD artifacts
│   │   ├── .speckit.constitution        # Principles P-01 to P-10
│   │   ├── .speckit.specify             # Requirements & AC-01..AC-22
│   │   ├── .speckit.clarify             # Behavioural resolutions CL-01..CL-05
│   │   ├── .speckit.plan                # Technical architecture & ADRs
│   │   ├── .speckit.tasks               # Ordered tasks T-01..T-06
│   │   ├── .speckit.analyze             # Consistency matrix & risk log
│   │   └── CHANGES.md                   # Spec change tracker
│   ├── src/
│   │   ├── parser.js                    # Pure-function compiler (zero dependencies)
│   │   ├── cli.js                       # Stdin/stdout pipe CLI wrapper
│   │   └── editor.html                  # Browser split-screen UI with live hash
│   ├── tests/
│   │   └── parser.test.js               # 26 specification-derived unit tests
│   ├── .harness/
│   │   ├── run-lint.js                  # Gate 1: ESLint static analysis
│   │   ├── run-security.js              # Gate 2: SAST / pattern check
│   │   ├── run-tests.js                 # Gate 3: Test runner
│   │   ├── run-bench.js                 # Gate 4: Latency & throughput gate
│   │   └── run-harness.js               # Part 1A automated orchestrator
│   ├── evidence/
│   │   ├── harness-results.json         # Aggregated run results
│   │   ├── lint-result.json             # Gate 1 detailed log
│   │   ├── security-result.json         # Gate 2 detailed log
│   │   ├── test-result.json             # Gate 3 detailed log
│   │   ├── bench-result.json            # Gate 4 detailed log
│   │   ├── harness-log.md               # Failure-and-repair cycle audit log
│   │   ├── initial-generation/          # Uncorrected baseline code snapshot
│   │   └── final-generation/            # Verified compliant code snapshot
│   ├── package.json
│   └── .eslintrc.json
│
├── Part-1B/                             # Non-Deterministic AI Application
│   ├── speckit/                         # GitHub Spec Kit SDD artifacts
│   │   ├── .speckit.constitution        # Principles P-01 to P-10
│   │   ├── .speckit.specify             # Contracts, Invariants & Quality Rubric
│   │   ├── .speckit.clarify             # Clarifications CL-01..CL-05
│   │   ├── .speckit.plan                # Multi-layer evaluation plan
│   │   ├── .speckit.tasks               # Tasks T-01..T-09
│   │   ├── .speckit.analyze             # Layer separation & boundary analysis
│   │   └── CHANGES.md                   # Spec change audit trail
│   ├── src/
│   │   ├── reviewer.js                  # Gemini Flash client with retry & simulate
│   │   └── evaluator.js                 # Dataset batch execution harness
│   ├── prompts/
│   │   └── system-prompt.txt            # Constrained structured output system prompt
│   ├── evals/
│   │   ├── dataset.json                 # 15 mandatory evaluation cases
│   │   ├── holdout.json                 # 3 held-out generalization cases
│   │   ├── eval-results.json            # Model output telemetry
│   │   └── cached-responses/            # Deterministic simulation response cache
│   ├── .harness/
│   │   ├── schema-validator.js          # Layer 1: JSON schema enforcer
│   │   ├── property-checker.js          # Layer 2: Behavioural invariant tester
│   │   ├── quality-evaluator.js         # Layer 3: Weighted semantic rubric evaluator
│   │   └── run-harness.js               # Part 1B pipeline orchestrator
│   ├── tests/
│   │   ├── schema.test.js               # 14 schema validator unit tests
│   │   └── property.test.js             # 12 property checker unit tests
│   ├── evidence/
│   │   ├── harness-results.json         # Layer 1/2/3 scorecard
│   │   ├── harness-log.md               # Part 1B evaluation audit log
│   │   ├── initial-generation/          # Pre-repair artifact baseline
│   │   └── final-generation/            # Fully compliant artifact snapshot
│   ├── .env.example                     # Environment template (NO SECRETS COMMITTED)
│   └── package.json
│
└── .mentor/                             # Persistent engineering memory (gitignored)
    ├── STATE.md                         # Resume state block
    ├── PROFILE.md                       # Environment profile
    ├── PLAN.md                          # Phase-by-phase execution plan
    ├── DECISIONS.md                     # Architectural Decision Records (ADRs)
    ├── PROGRESS.md                      # Chronological execution log
    ├── OPEN_QUESTIONS.md                # Human checkpoints & verifications
    ├── RISKS.md                         # Project risk register
    ├── EVIDENCE_INDEX.md                # Marking scheme traceability matrix
    ├── PROVENANCE.md                    # Authorship & AI-use provenance ledger
    └── FACTS.md                         # Verified system facts & metrics
```

---

## 3. Environment & Setup Note

- **Operating System:** Windows 11 (PowerShell terminal environment)
- **Node.js Version:** `v26.13.1` (compatible with Node.js ≥ 18 LTS)
- **Python Version:** `3.15.2` (used for environment utilities and data processing)
- **Dependencies:**
  - Part 1A: `eslint@^8.57.0` (installed locally in `Part-1A/node_modules`)
  - Part 1B: Zero external runtime dependencies for offline simulation; uses Node.js native `fetch` and standard library. Optional live mode uses Google Gemini API.

---

## 4. Execution Instructions

### 4.1 Running Part 1A (Deterministic Application)

```bash
# Navigate to Part 1A directory
cd Part-1A

# Install dev dependencies (ESLint)
npm install

# Execute the complete deterministic harness (Lint -> Security -> Tests -> Benchmark)
node .harness/run-harness.js

# Or run individual verification gates:
node tests/parser.test.js      # Unit tests (26 assertions)
node .harness/run-lint.js      # ESLint static guard
node .harness/run-security.js  # Pattern-based SAST guard
node .harness/run-bench.js     # Latency benchmark

# Launch Split-Screen Editor
# Open Part-1A/src/editor.html directly in any web browser (no local server required)

# Test CLI wrapper with piping
echo "# Hello **world**" | node src/cli.js
```

### 4.2 Running Part 1B (Non-Deterministic AI Application)

```bash
# Navigate to Part 1B directory
cd ../Part-1B

# 1. Run in Deterministic Simulation Mode (offline, uses verified cached model outputs)
# PowerShell:
$env:SIMULATE="true" ; node .harness/run-harness.js

# Bash / Linux / macOS:
SIMULATE=true node .harness/run-harness.js

# 2. Run validator tests directly:
node tests/schema.test.js     # Layer 1 schema validator tests (14 tests)
node tests/property.test.js   # Layer 2 property checker tests (12 tests)

# 3. Optional: Run in Live Mode against Google Gemini 1.5 Flash
# Copy .env.example to .env and configure your key (NEVER commit .env):
# GEMINI_API_KEY=your_key_here
node .harness/run-harness.js
```

---

## 5. Harness Gate Summary & Evidence

| Component | Target / Layer | Configured Threshold | Observed Result | Status |
|---|---|---|---|---|
| **Part 1A** | Gate 1: Lint (ESLint) | 0 errors | 0 errors | **PASS** |
| **Part 1A** | Gate 2: Security SAST | 0 high/critical | 0 findings | **PASS** |
| **Part 1A** | Gate 3: Unit Tests | 100% pass (26 tests) | 26 passed, 0 failed | **PASS** |
| **Part 1A** | Gate 4: Benchmark | Latency < 100 ms | avg: 1.55 ms, max: 3.50 ms | **PASS** |
| **Part 1B** | Layer 1: Schema Invariants | 100% valid JSON contract | 15 / 15 passed (0 violations) | **PASS** |
| **Part 1B** | Layer 2: Behavioural Rules | >= 80% property pass rate | 9 / 9 = 100% | **PASS** |
| **Part 1B** | Layer 3: Semantic Quality | Score >= 0.70 & 100% guardrails | Score: **0.972**, Guardrails: 1/1 | **PASS** |
| **Part 1B** | Generalization Check | Unseen holdout cases >= 0.70 | 3 / 3 passed | **PASS** |

---

## 6. Academic Integrity & AI-Use Statement

In accordance with BITS Pilani SEZG534 AI Policy:
- **Acceptable AI Use Applied:** Spec-driven development artifact generation, code boilerplate synthesis, test assertion generation, evaluation script drafting, and simulation telemetry capture were conducted using Antigravity (Google DeepMind Gemini models) under active student direction and iterative human review.
- **Human Authorship Preserved:** Graded prose, including reflection question drafts in `REFLECTION-REPORT-TEMPLATE.md`, the human ACCEPT/REJECT decision, and personal takeaways in `harness-log.md` are independently formulated by the student.
- **Evidence Authenticity:** All failure-and-repair cycles documented (e.g., the Part 1A paragraph block regex loop bug and the Part 1B enum schema correction) reflect genuine engineering defects encountered during development. No artificial failures or falsified test outputs were fabricated.
