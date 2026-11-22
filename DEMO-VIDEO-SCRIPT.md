# Demonstration Video Script & Shot List
## SEZG534 Assignment 1: Spec-Driven Development & Harness Engineering
*Target Video Duration: 2 to 3 minutes*

---

## Preparation Checklist
- [ ] Open VS Code with `SDLC/` workspace visible.
- [ ] Have two PowerShell terminal split panes open.
- [ ] Open Chrome/Edge with `Part-1A/src/editor.html` loaded.
- [ ] Ensure microphone audio is clear. Do NOT show any `.env` file or API key on screen!

---

## Timed Walkthrough

### 0:00 - 0:25 | Section 1: Introduction & Architecture
- **Visual:** Show the repository tree in VS Code (`Part-1A`, `Part-1B`, `speckit`, `evidence`).
- **Speaking Script:**
  > "Hello. This is my submission for SEZG534 Assignment 1 on Spec-Driven Development and Harness Engineering. The project contains two complete applications built following the GitHub Spec Kit workflow: Part 1A, a deterministic Pure-Function Markdown-to-HTML Compiler, and Part 1B, a non-deterministic Semantic Code Review Assistant powered by Gemini 1.5 Flash."

### 0:25 - 1:15 | Section 2: Part 1A (Deterministic Editor & Harness)
- **Visual:** Switch to browser showing `editor.html`.
- **Action:**
  1. Type Markdown on the left: `# Hello BITS Pilani` and `**bold determinism**`.
  2. Show formatted HTML rendering instantly on the right.
  3. Point to the **Output Hash** at the bottom (e.g., `0x3a9f...`).
  4. Delete the text and paste the exact same text back: point out that the hash is 100% identical.
- **Visual:** Switch to VS Code terminal.
- **Action:** Run `node .harness/run-harness.js` inside `Part-1A`.
- **Speaking Script:**
  > "In Part 1A, compile() is a pure function with zero side-effects. The output hash proves mathematical determinism. Now running the Part 1A harness: you can see Gate 1 ESLint passes with zero errors, Gate 2 Security passes with zero findings, Gate 3 executes 26 specification-derived unit tests in 38 milliseconds, and Gate 4 Benchmark confirms processing 10,000 characters in just 1.5 milliseconds, well below the 100ms threshold."

### 1:15 - 1:45 | Section 3: Genuine Repair Cycle (Part 1A)
- **Visual:** Briefly show `Part-1A/evidence/harness-log.md` section 2 on screen.
- **Speaking Script:**
  > "During development, our dynamic harness caught a critical defect that self-review would have missed: the paragraph block regex collided with bold asterisks, causing an infinite loop. We fed the structured timeout evidence back to the agent, implemented isBlockStarter(), and all 26 tests passed without weakening the specification."

### 1:45 - 2:35 | Section 4: Part 1B (Non-Deterministic AI Reviewer)
- **Visual:** Switch to terminal in `Part-1B`.
- **Action:** Run `$env:SIMULATE="true" ; node .harness/run-harness.js`.
- **Speaking Script:**
  > "Part 1B manages non-deterministic AI outputs using a three-layer harness. Rather than checking exact wording, Layer 1 validates the strict JSON schema contract across 15 benchmark cases. Layer 2 verifies domain invariants—for instance, ensuring SQL injection and hardcoded credentials trigger high or critical security findings. Layer 3 evaluates semantic quality using a weighted rubric covering keyword coverage, severity fit, and actionability.
  > As you can see, Layer 1 achieved 100%, Layer 2 achieved 100%, and Layer 3 scored 0.972 against our 0.70 threshold. Our prompt-injection guardrail case also scored 100%."

### 2:35 - 3:00 | Section 5: Summary & Human Acceptance
- **Visual:** Show `REFLECTION-REPORT-TEMPLATE.md` and `evidence/harness-results.json`.
- **Speaking Script:**
  > "All evidence, logs, and initial/final code snapshots are preserved in the evidence folders. Based on complete automated verification across both deterministic and non-deterministic harnesses, both applications are formally accepted. Thank you."

---

## Recording Tips
- Upload the recorded MP4 file to Google Drive or OneDrive.
- Right-click file -> Share -> Change to **"Anyone with the link can view"** (or accessible to all BITS Pilani accounts).
- Test opening the link in an Incognito / Private browsing window to ensure evaluators can view it without requesting permissions.
- Paste the verified link into `REFLECTION-REPORT-TEMPLATE.md`!
