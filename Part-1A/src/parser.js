// Pure-function Markdown-to-HTML compiler
// No imports. compile(markdown: string) -> html: string
// Implements: AC-01..AC-22, NFR-01..03

/* eslint-disable no-param-reassign */

/**
 * Escape HTML entities in raw text to prevent XSS (NFR-03 / AC-15).
 * Applied before any Markdown rule so that raw HTML in input is neutralised.
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Process inline Markdown rules: bold, italic, inline-code, link, image,
 * strikethrough. Applied to text that has already been HTML-escaped.
 */
function inlineRules(text) {
  // Inline code (must come before bold/italic to protect backtick content)
  text = text.replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`);

  // Strikethrough AC-21
  text = text.replace(/~~([^~]+)~~/g, (_, t) => `<del>${t}</del>`);

  // Bold AC-04
  text = text.replace(/\*\*([^*]+)\*\*/g, (_, t) => `<strong>${t}</strong>`);

  // Italic AC-05
  text = text.replace(/\*([^*]+)\*/g, (_, t) => `<em>${t}</em>`);

  // Image AC-13 (before link so ![...](…) is matched first)
  text = text.replace(/!\[([^\]]*)\]\(([^)]*)\)/g, (_, alt, src) => {
    const safeSrc = /^javascript:/i.test(src.trim()) ? '#' : src;
    return `<img src="${safeSrc}" alt="${alt}">`;
  });

  // Link AC-12 with javascript: protection AC-16
  text = text.replace(/\[([^\]]+)\]\(([^)]*)\)/g, (_, label, href) => {
    const safeHref = /^javascript:/i.test(href.trim()) ? '#' : href;
    return `<a href="${safeHref}">${label}</a>`;
  });

  return text;
}

/**
 * Returns true when the line starts a block-level construct (not a paragraph).
 * Critical: must NOT match lines that start with inline markers like ** or ~~.
 */
function isBlockStarter(line) {
  if (line === '') return true;                           // blank
  if (/^#{1,6}\s/.test(line)) return true;              // heading
  if (/^---+$/.test(line.trim())) return true;          // HR ---
  if (/^\*\*\*+$/.test(line.trim())) return true;       // HR ***
  if (/^>\s/.test(line)) return true;                   // blockquote
  if (/^[-+]\s/.test(line)) return true;                // unordered list (- or +)
  if (/^\*\s/.test(line)) return true;                  // unordered list (* only, not **)
  if (/^\d+\.\s/.test(line)) return true;              // ordered list
  if (/^```/.test(line)) return true;                   // fenced code
  return false;
}

/**
 * compile – pure function: Markdown string → HTML string.
 * Deterministic: same input always yields same output (AC-18).
 */
function compile (markdown) {
  if (!markdown) return '';

  const lines = markdown.split('\n');
  const output = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // ── Fenced code block AC-07 ──────────────────────────────────────
    if (/^```/.test(line)) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(escapeHtml(lines[i]));
        i += 1;
      }
      output.push(`<pre><code>${codeLines.join('\n')}</code></pre>`);
      i += 1;
      continue;
    }

    // ── ATX Headings AC-01..AC-03, AC-19..AC-20 ─────────────────────
    const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = inlineRules(escapeHtml(headingMatch[2]));
      output.push(`<h${level}>${text}</h${level}>`);
      i += 1;
      continue;
    }

    // ── Horizontal rule AC-11 ────────────────────────────────────────
    if (/^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim())) {
      output.push('<hr>');
      i += 1;
      continue;
    }

    // ── Blockquote AC-10 ────────────────────────────────────────────
    if (/^>\s/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s/.test(lines[i])) {
        quoteLines.push(inlineRules(escapeHtml(lines[i].replace(/^>\s/, ''))));
        i += 1;
      }
      output.push(`<blockquote>${quoteLines.join(' ')}</blockquote>`);
      continue;
    }

    // ── Unordered list AC-08 (- item, + item, * item — but NOT ** or *word) ──
    if (/^[-+]\s/.test(line) || /^\*\s/.test(line)) {
      const items = [];
      while (i < lines.length && (/^[-+]\s/.test(lines[i]) || /^\*\s/.test(lines[i]))) {
        items.push(`<li>${inlineRules(escapeHtml(lines[i].replace(/^[-+*]\s/, '')))}</li>`);
        i += 1;
      }
      output.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // ── Ordered list AC-09 ───────────────────────────────────────────
    if (/^\d+\.\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        items.push(`<li>${inlineRules(escapeHtml(lines[i].replace(/^\d+\.\s/, '')))}</li>`);
        i += 1;
      }
      output.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // ── Blank line ───────────────────────────────────────────────────
    if (line.trim() === '') {
      i += 1;
      continue;
    }

    // ── Paragraph AC-14 (AC-22 multi-para via blank-line skip above) ─
    const paraLines = [];
    while (i < lines.length && !isBlockStarter(lines[i])) {
      paraLines.push(inlineRules(escapeHtml(lines[i])));
      i += 1;
    }
    if (paraLines.length > 0) {
      output.push(`<p>${paraLines.join(' ')}</p>`);
    } else {
      // Safety: if isBlockStarter said yes but nothing else matched, advance
      i += 1;
    }
  }

  return output.join('\n');
}
compile();

// export { compile };
