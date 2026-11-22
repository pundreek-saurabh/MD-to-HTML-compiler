// Self-contained test runner using node:assert/strict
// Runs in the same process – no subprocess, no file watcher hang
// Implements all 25 acceptance-criterion tests for compile()
// Compatible with Node.js >= 18; exits 0 on PASS, 1 on FAIL.

import assert from 'node:assert/strict';
import { compile } from '../src/parser.js';

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    console.log(`  ok ${passed + failed + 1} - ${name}`);
    passed++;
  } catch (err) {
    console.log(`  not ok ${passed + failed + 1} - ${name}`);
    console.log(`    # ${err.message}`);
    failures.push({ name, error: err.message });
    failed++;
  }
}

// ── Headings ────────────────────────────────────────────────────
test('AC-01: H1 heading', () => {
  assert.equal(compile('# Hello'), '<h1>Hello</h1>');
});
test('AC-02: H2 heading', () => {
  assert.equal(compile('## World'), '<h2>World</h2>');
});
test('AC-03: H3 heading', () => {
  assert.equal(compile('### Title'), '<h3>Title</h3>');
});
test('AC-19: H4 heading', () => {
  assert.equal(compile('#### Sub'), '<h4>Sub</h4>');
});
test('AC-20: H5 heading', () => {
  assert.equal(compile('##### Sub'), '<h5>Sub</h5>');
});

// ── Inline styles ────────────────────────────────────────────────
test('AC-04: bold', () => {
  assert.equal(compile('**bold**'), '<p><strong>bold</strong></p>');
});
test('AC-05: italic', () => {
  assert.equal(compile('*italic*'), '<p><em>italic</em></p>');
});
test('AC-06: inline code', () => {
  assert.equal(compile('`code`'), '<p><code>code</code></p>');
});
test('AC-21: strikethrough', () => {
  assert.equal(compile('~~text~~'), '<p><del>text</del></p>');
});

// ── Code block ───────────────────────────────────────────────────
test('AC-07: fenced code block', () => {
  const md = '```\nhello\n```';
  assert.equal(compile(md), '<pre><code>hello</code></pre>');
});

// ── Lists ────────────────────────────────────────────────────────
test('AC-08: unordered list single item', () => {
  assert.equal(compile('- item'), '<ul><li>item</li></ul>');
});
test('AC-08: unordered list multiple items', () => {
  const md = '- one\n- two\n- three';
  assert.equal(compile(md), '<ul><li>one</li><li>two</li><li>three</li></ul>');
});
test('AC-09: ordered list single item', () => {
  assert.equal(compile('1. item'), '<ol><li>item</li></ol>');
});
test('AC-09: ordered list multiple items', () => {
  const md = '1. first\n2. second';
  assert.equal(compile(md), '<ol><li>first</li><li>second</li></ol>');
});

// ── Block elements ───────────────────────────────────────────────
test('AC-10: blockquote', () => {
  assert.equal(compile('> quote'), '<blockquote>quote</blockquote>');
});
test('AC-11: horizontal rule', () => {
  assert.equal(compile('---'), '<hr>');
});
test('AC-14: paragraph', () => {
  assert.equal(compile('plain text'), '<p>plain text</p>');
});
test('AC-22: multiple paragraphs separated by blank line', () => {
  const md = 'para1\n\npara2';
  assert.equal(compile(md), '<p>para1</p>\n<p>para2</p>');
});

// ── Links and images ─────────────────────────────────────────────
test('AC-12: hyperlink', () => {
  assert.equal(compile('[text](https://example.com)'), '<p><a href="https://example.com">text</a></p>');
});
test('AC-13: image', () => {
  assert.equal(compile('![alt](img.png)'), '<p><img src="img.png" alt="alt"></p>');
});

// ── Safety ───────────────────────────────────────────────────────
test('AC-15: raw <script> tag is escaped, not executed', () => {
  const result = compile('<script>alert(1)</script>');
  assert.ok(!result.includes('<script>'), 'script tag must be escaped');
  assert.ok(result.includes('&lt;script&gt;'), 'must contain escaped form');
});
test('AC-16: javascript: href is blocked (lowercase)', () => {
  const result = compile('[x](javascript:alert(1))');
  assert.ok(!result.includes('javascript:'), 'javascript: must be blocked');
});
test('AC-16: javascript: href is blocked (mixed case)', () => {
  const result = compile('[x](JavaScript:alert(1))');
  const lower = result.toLowerCase();
  assert.ok(!lower.includes('javascript:'), 'JavaScript: (mixed case) must be blocked');
});

// ── Edge cases ───────────────────────────────────────────────────
test('AC-17: empty string returns empty string', () => {
  assert.equal(compile(''), '');
});
test('AC-18: determinism – same input returns identical output twice', () => {
  const md = '# Hello\n\n**world** and *italic*';
  const r1 = compile(md);
  const r2 = compile(md);
  assert.equal(r1, r2, 'compile must be deterministic');
});
test('AC-18: determinism – complex document is stable', () => {
  const md = '# Title\n\n## Sub\n\n- item 1\n- item 2\n\n```\ncode\n```\n\n> blockquote\n\n---\n\n[link](https://x.com)';
  assert.equal(compile(md), compile(md));
});

// ── Summary ──────────────────────────────────────────────────────
const total = passed + failed;
console.log('');
console.log(`# tests ${total}`);
console.log(`# pass  ${passed}`);
console.log(`# fail  ${failed}`);

if (failed > 0) {
  console.log('\nFailed tests:');
  failures.forEach(f => console.log(`  - ${f.name}: ${f.error}`));
  process.exit(1);
} else {
  console.log('\nAll tests passed.');
  process.exit(0);
}
