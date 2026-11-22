# PART 1C: ASSESSED REFLECTION QUESTIONS
## Course: AI-Augmented Software Development Life Cycle (SE* ZG534)
### BITS Pilani — Assignment 1 Submission Document

> **INSTRUCTIONS TO STUDENT:**
> 1. Fill in your personal details, GitHub repository link, and Demonstration Video link below.
> 2. Fill in the Part 1A and Part 1B Problem Statement summaries in your own words.
> 3. Answer Questions 1 to 5 using the **Evidence Fact Sheet & Coach Guide** provided at the bottom of this document. Keep your answers concise, specific, and grounded in your actual artifacts and numbers.
> 4. Export or copy this document as a PDF/Word file and upload **ONLY this document** to the BITS Pilani LMS portal.

---

## Student Details

- **Student Name:** [Your Full Name]
- **Student ID:** [Your BITS Student ID, e.g., 2024xx04xxx]
- **Institutional Email:** [Your @pilani.bits-pilani.ac.in email]
- **GitHub Repository Link:** [https://github.com/your-username/your-repo-name] *(Must be public and accessible)*
- **Demonstration Video Link:** [Google Drive or OneDrive Link] *(Ensure shared with "Anyone with link" or accessible to all BITS email IDs)*

---

## Part 1A Problem Statement Summary

*Provide a concise description of the problem, intended users, key requirements, and expected outcome (approx. 70–100 words).*

**Response:**
[Your answer here. Mention: A pure-function Markdown-to-HTML compiler paired with a split-screen live editor. Explain that it is intended for technical writers and developers needing predictable, zero-dependency Markdown rendering. State the key requirement of strict mathematical determinism—where raw input text alone dictates the exact DOM structure and hash without hidden state—and that the expected outcome is a fully verified, zero-dependency compiler with sub-5ms performance and 100% test coverage.]

---

## Part 1B Problem Statement Summary

*Provide a concise description of the problem, non-deterministic behaviour, expected output, and evaluation approach (approx. 70–100 words).*

**Response:**
[Your answer here. Mention: A Semantic Code Review and Refactoring Assistant powered by Google Gemini 1.5 Flash that analyzes code snippets across security, performance, maintainability, and correctness. State that non-deterministic behavior arises from natural-language LLM output variability. Explain that the expected output is a strict JSON contract conforming to ReviewResult. Describe the evaluation approach: a single multi-layer harness combining Layer 1 structural schema validation, Layer 2 behavioural invariant checks, and Layer 3 weighted semantic rubric scoring evaluated against a 15-case benchmark.]

---

## Assessed Reflection Questions (1 Mark Each)

### Question 1: Specification Influence (1 mark)
*Identify one concrete decision in your implementation that was directly shaped by a Spec Kit artifact (constitution, specification, clarification, plan, or tasks). Explain the traceability from the artifact to the implemented decision.*

**Response:**
[Write your response here in your own words. Refer to Fact Sheet Item 1 below for exact artifact IDs and code references.]

---

### Question 2: Harness Value in Part 1A (1 mark)
*Describe one issue detected by the deterministic harness that would have been missed or less reliably detected by simply asking the coding agent to review its own output. State the relevant harness gate/evidence and how the issue was resolved.*

**Response:**
[Write your response here in your own words. Refer to Fact Sheet Item 2 below for exact gate details and the infinite loop defect.]

---

### Question 3: Evaluating Non-Determinism in Part 1B (1 mark)
*Choose one evaluation case where exact string matching would be inappropriate. Explain which schema constraint, invariant/property, and semantic/quality criterion you used instead, and why these checks were suitable.*

**Response:**
[Write your response here in your own words. Refer to Fact Sheet Item 3 below for case-001 SQL injection analysis.]

---

### Question 4: Feedback and Self-Healing (1 mark)
*Using one actual repair cycle from either part, explain what failure evidence was fed back to the coding agent, what changed in the next attempt, and whether the repair solved the root cause without weakening the specification or harness.*

**Response:**
[Write your response here in your own words. Refer to Fact Sheet Item 4 below for the Part 1A paragraph parser repair cycle.]

---

### Question 5: Human Accountability (1 mark)
*Identify one limitation or residual risk that remained even after the harness reported PASS. Explain the final human ACCEPT/REJECT decision and what additional control you would introduce before using the application in a higher-risk or production setting.*

**Response:**
[Write your response here in your own words. Refer to Fact Sheet Item 5 below for residual risks and proposed production controls.]

---
---

# COACH MODE: Evidence Fact Sheet & Writing Guide
*(Use the verified data below to substantiate your answers; do not copy verbatim into your responses)*

### Fact Sheet Item 1 (For Question 1 — Specification Influence)
- **Artifact:** `Part-1A/speckit/.speckit.clarify` -> **Clarification ID:** `CL-05` (Case-insensitive javascript: URL protection) & `Part-1A/speckit/.speckit.specify` -> `AC-16`.
- **Traceability Chain:**
  1. **Spec Requirement:** `AC-16` mandated that raw links like `[x](javascript:alert(1))` must have their href stripped or replaced with `#` to neutralize XSS.
  2. **Upstream Clarification:** `CL-05` explicitly resolved an ambiguity: attackers can bypass lowercase checks using mixed casing like `JavaScript:` or `jAvAsCrIpt:`. The clarification mandated case-insensitive matching (`/i`).
  3. **Implementation Decision:** In `Part-1A/src/parser.js` (line 44), link and image URL sanitization explicitly applies `safeHref = /^javascript:/i.test(href.trim()) ? '#' : href;`.
  4. **Verification:** In `Part-1A/tests/parser.test.js`, two distinct unit tests verify this: `AC-16 (lowercase)` and `AC-16 (mixed case)`.

### Fact Sheet Item 2 (For Question 2 — Harness Value in Part 1A)
- **Gate:** Dynamic Test Gate (`Part-1A/.harness/run-tests.js`).
- **Defect Detected:** In the initial generation of `src/parser.js`, the paragraph parsing block used `/^[#>*+\-\d]/` to stop paragraph accumulation. Because `*` was in that character class, any line starting with bold formatting like `**bold**` was treated as an unhandled block marker. The unordered list matcher required `* ` (star-space), so neither branch consumed the line, leaving loop index `i` unchanged and causing an infinite execution loop.
- **Why LLM Self-Review Would Miss It:** When an LLM inspects its own code statically, it reads the regex as "skipping list items" and suffers from confirmation bias (circular validation). It assumes the line will be parsed by the list branch. Only dynamic physical test execution with a timeout sensor reveals that the process never terminates on input `**bold**`.
- **Resolution:** Replaced the character class with an explicit `isBlockStarter()` helper using precise regexes (e.g. `/^\*\s/` for lists vs `/^\*\*/` for bold) and a fallback loop counter increment. All 26 tests then passed in under 40ms.

### Fact Sheet Item 3 (For Question 3 — Evaluating Non-Determinism in Part 1B)
- **Case Reference:** `case-001` (SQL injection via string concatenation in Python) from `Part-1B/evals/dataset.json`.
- **Why Exact Match Fails:** Gemini 1.5 Flash outputs different natural language phrasing across runs: Run A might say *"SQL injection vulnerability in cursor query"*, while Run B might say *"User input concatenated directly into SQL command"*. Exact string matching would produce false test failures.
- **Replacement Checks:**
  1. *Schema Constraint (Layer 1):* Enforces `ReviewResult` structure (`AC-S1`..`AC-S10`), ensuring `findings` is an array and each finding contains non-empty `id`, `severity`, `category`, `message`, and `suggestion` strings <= 300 characters.
  2. *Invariant / Property (Layer 2):* `AC-P1` mandates that for `case-001`, at least one finding must have `category == "security"` AND `severity in ["high", "critical"]`. In addition, `AC-P8` requires `overall_quality == "poor"` whenever a critical finding exists.
  3. *Semantic Quality Rubric (Layer 3):* Rubric evaluates keyword coverage (presence of any term from `["sql injection", "parameterized", "prepared statement", "placeholder"]` = 40%), severity alignment with ground truth (critical = 35%), and suggestion actionability (presence of verbs like `replace`, `use`, `sanitize` = 25%). Score achieved: 1.0 / 1.0.

### Fact Sheet Item 4 (For Question 4 — Feedback and Self-Healing)
- **Selected Cycle:** Part 1A Paragraph Block Repair Cycle (documented in `Part-1A/evidence/harness-log.md` §2).
- **Failure Evidence Fed Back:** The test runner hung on test assertion 6 (`AC-04: bold`). The structured failure report indicated:
  ```json
  { "gate": "tests", "failedTest": "AC-04", "status": "TIMEOUT_HANG", "input": "**bold**", "expected": "<p><strong>bold</strong></p>" }
  ```
- **What Changed:** The coding agent refactored the paragraph loop in `src/parser.js`, replacing the naive regex with `isBlockStarter(line)` which checks exact prefixes (`/^#{1,6}\s/`, `/^\*\s/`, `/^[-+]\s/`, `/^---+$/`, etc.) and ensures that if no block matches, the line is safely consumed and `i` always increments.
- **Integrity Preserved:** Re-running `.harness/run-harness.js` verified that all 26 unit tests passed, ESLint passed with 0 errors and zero suppression comments, and benchmark latency remained at 1.55 ms. No test assertions were lowered or removed.

### Fact Sheet Item 5 (For Question 5 — Human Accountability & Residual Risk)
- **Residual Risks Disclosed:**
  1. *Part 1A Markdown Parser:* Nested inline combinations (e.g., `***bold-italic***` or `**bold \`code\`**`) are not supported by the simple regex engine (CL-02 limitation). Furthermore, HTML sanitization uses entity escaping but does not support full DOMPurify-grade HTML AST cleaning.
  2. *Part 1B AI Reviewer:* The 15 evaluation cases in `evals/dataset.json` represent a synthetic benchmark. In production, complex multi-file contexts or obfuscated injection payloads could evade detection or cause LLM hallucinations.
- **Human Decision:** ACCEPT for educational prototype / CI pre-commit linting; CONDITIONAL ACCEPT for developer tooling; REJECT for automated production security gating without secondary controls.
- **Additional Control Proposed for Production:**
  - Introduce an AST-based parser (e.g. Tree-sitter) ahead of the LLM to build a deterministic Code Property Graph (CPG), combined with an automated static analysis tool (e.g. Semgrep enterprise / SonarQube) as an unbypassable pre-gate before LLM triage.
