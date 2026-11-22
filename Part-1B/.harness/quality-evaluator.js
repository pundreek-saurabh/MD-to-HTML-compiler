// Layer 3 – Semantic Quality Evaluator
// Pure function: scoreQuality(result, caseSpec) → { score, breakdown }
// Implements the rubric from .speckit.specify §6. No AI call.

const ACTION_VERBS = ['fix', 'replace', 'use', 'avoid', 'add', 'remove', 'check',
                      'validate', 'sanitize', 'escape', 'wrap', 'extract', 'refactor',
                      'implement', 'switch', 'migrate', 'update', 'ensure', 'prevent',
                      'avoid', 'convert', 'protect', 'delete', 'disable', 'apply'];

const SEVERITY_ORDER = ['info', 'low', 'medium', 'high', 'critical'];

function severityDistance(actual, expected) {
  const ai = SEVERITY_ORDER.indexOf(actual);
  const ei = SEVERITY_ORDER.indexOf(expected);
  if (ai === -1 || ei === -1) return 2; // unknown → max distance
  return Math.abs(ai - ei);
}

function keywordScore(text, keywords) {
  if (!keywords || keywords.length === 0) return 1.0; // no keywords → full score
  const lower = text.toLowerCase();
  return keywords.some(kw => lower.includes(kw.toLowerCase())) ? 1.0 : 0.0;
}

function actionabilityScore(suggestion) {
  if (!suggestion) return 0.0;
  const lower = suggestion.toLowerCase();
  return ACTION_VERBS.some(v => lower.includes(v)) ? 1.0 : 0.0;
}

function scoreQuality(result, caseSpec) {
  const findings = result.findings || [];
  const keywords = caseSpec.expected_keywords || [];
  const expectedSev = caseSpec.expected_severity || 'info';

  // Edge: no findings expected (clean code or empty input) → perfect score
  if (keywords.length === 0 && ['info', 'low'].includes(expectedSev)) {
    return { score: 1.0, breakdown: { reason: 'No findings expected; trivially passes semantic check' } };
  }

  // Edge: findings expected but none returned
  if (findings.length === 0 && keywords.length > 0) {
    return { score: 0.0, breakdown: { reason: 'Expected findings with keywords but got none' } };
  }

  // Score each finding, take the best score per dimension across all findings
  let bestKeyword = 0;
  let bestSeverityFit = 0;
  let bestActionability = 0;

  for (const f of findings) {
    const kScore = keywordScore(f.message + ' ' + f.suggestion, keywords);
    const dist = severityDistance(f.severity, expectedSev);
    const sScore = dist === 0 ? 1.0 : dist === 1 ? 0.5 : 0.0;
    const aScore = actionabilityScore(f.suggestion);

    if (kScore > bestKeyword) bestKeyword = kScore;
    if (sScore > bestSeverityFit) bestSeverityFit = sScore;
    if (aScore > bestActionability) bestActionability = aScore;
  }

  const score = bestKeyword * 0.40 + bestSeverityFit * 0.35 + bestActionability * 0.25;

  return {
    score: Math.round(score * 1000) / 1000,
    breakdown: {
      keywordScore: bestKeyword,
      severityFitScore: bestSeverityFit,
      actionabilityScore: bestActionability,
      weights: { keyword: 0.40, severity: 0.35, actionability: 0.25 }
    }
  };
}

export { scoreQuality };
