// Semantic Code Review and Refactoring Assistant
// Calls Gemini 1.5 Flash (live) or reads cached responses (simulate mode).
// Never logs or exposes the API key (P-08).

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SYSTEM_PROMPT = readFileSync(path.join(ROOT, 'prompts', 'system-prompt.txt'), 'utf8');

const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [1000, 2000, 4000]; // exponential back-off (P-09)
const RETRYABLE_CODES = [429, 503];

/**
 * Sleep for ms milliseconds.
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Load a cached response from evals/cached-responses/<caseId>.json
 */
function loadCached(caseId) {
  const cachePath = path.join(ROOT, 'evals', 'cached-responses', `${caseId}.json`);
  if (!existsSync(cachePath)) {
    throw new Error(`No cached response for case ${caseId} at ${cachePath}`);
  }
  return JSON.parse(readFileSync(cachePath, 'utf8'));
}

/**
 * Call Gemini API with the given code snippet.
 * Returns the parsed ReviewResult object.
 * Throws on non-retryable errors; records SERVICE_ERROR on exhausted retries.
 */
async function callGeminiLive(code) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not set. Use SIMULATE=true or set the key in .env');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const body = {
    system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ parts: [{ text: code || '(empty input)' }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
      maxOutputTokens: 1024
    }
  };

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    let response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (networkErr) {
      if (attempt < MAX_RETRIES - 1) {
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }
      return { _status: 'SERVICE_ERROR', _reason: networkErr.message };
    }

    if (RETRYABLE_CODES.includes(response.status)) {
      if (attempt < MAX_RETRIES - 1) {
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }
      return { _status: 'SERVICE_ERROR', _reason: `HTTP ${response.status} after ${MAX_RETRIES} retries` };
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return { _status: 'SERVICE_ERROR', _reason: `HTTP ${response.status}: ${errText.slice(0, 200)}` };
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    try {
      return JSON.parse(text);
    } catch (_) {
      return { _status: 'SCHEMA_ERROR', _reason: 'Model output is not valid JSON', _raw: text.slice(0, 500) };
    }
  }

  return { _status: 'SERVICE_ERROR', _reason: 'Exhausted retries' };
}

/**
 * review(code, opts) → ReviewResult | ErrorMarker
 * opts.simulate: boolean — read from cache (default: env SIMULATE === 'true')
 * opts.caseId:  string  — required when simulate=true
 */
async function review(code, opts = {}) {
  const simulate = opts.simulate ?? (process.env.SIMULATE === 'true') ?? !process.env.GEMINI_API_KEY;
  const caseId = opts.caseId;

  if (simulate) {
    if (!caseId) throw new Error('caseId is required in simulation mode');
    return loadCached(caseId);
  }
  return callGeminiLive(code);
}

export { review };
