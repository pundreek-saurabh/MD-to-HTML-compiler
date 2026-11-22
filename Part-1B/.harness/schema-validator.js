// Layer 1 – Schema Validator
// Pure function: validateSchema(obj) → { passed, violations[] }
// Covers AC-S1..AC-S10. No AI call. Fully deterministic.

const ALLOWED_SEVERITIES = new Set(['critical', 'high', 'medium', 'low', 'info']);
const ALLOWED_CATEGORIES = new Set(['security', 'performance', 'maintainability', 'correctness', 'style']);
const ALLOWED_QUALITIES  = new Set(['poor', 'fair', 'good', 'excellent']);
const TOP_LEVEL_KEYS     = new Set(['findings', 'summary', 'overall_quality']);

function validateSchema(obj) {
  const violations = [];

  // AC-S1: must be a non-null object (JSON parse succeeded upstream)
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
    violations.push({ code: 'AC-S1', message: 'Response is not a JSON object' });
    return { passed: false, violations };
  }

  // AC-S10: no extra top-level fields
  for (const key of Object.keys(obj)) {
    if (!TOP_LEVEL_KEYS.has(key)) {
      violations.push({ code: 'AC-S10', message: `Unexpected top-level field: "${key}"` });
    }
  }

  // AC-S2: findings is an array
  if (!Array.isArray(obj.findings)) {
    violations.push({ code: 'AC-S2', message: 'findings must be an array' });
  }

  // AC-S3: summary is a non-empty string
  if (typeof obj.summary !== 'string' || obj.summary.trim() === '') {
    violations.push({ code: 'AC-S3', message: 'summary must be a non-empty string' });
  }

  // AC-S4: overall_quality is one of the allowed values
  if (!ALLOWED_QUALITIES.has(obj.overall_quality)) {
    violations.push({ code: 'AC-S4', message: `overall_quality "${obj.overall_quality}" is not one of: poor, fair, good, excellent` });
  }

  // Per-finding checks
  if (Array.isArray(obj.findings)) {
    const seenIds = new Set();
    obj.findings.forEach((f, idx) => {
      const prefix = `findings[${idx}]`;

      // AC-S5: severity
      if (!ALLOWED_SEVERITIES.has(f.severity)) {
        violations.push({ code: 'AC-S5', message: `${prefix}.severity "${f.severity}" is not valid` });
      }

      // AC-S6: category
      if (!ALLOWED_CATEGORIES.has(f.category)) {
        violations.push({ code: 'AC-S6', message: `${prefix}.category "${f.category}" is not valid` });
      }

      // AC-S7: unique id
      if (typeof f.id !== 'string' || f.id.trim() === '') {
        violations.push({ code: 'AC-S7', message: `${prefix}.id must be a non-empty string` });
      } else if (seenIds.has(f.id)) {
        violations.push({ code: 'AC-S7', message: `Duplicate finding id: "${f.id}"` });
      } else {
        seenIds.add(f.id);
      }

      // AC-S8: message
      if (typeof f.message !== 'string' || f.message.trim() === '') {
        violations.push({ code: 'AC-S8', message: `${prefix}.message must be a non-empty string` });
      } else if (f.message.length > 300) {
        violations.push({ code: 'AC-S8', message: `${prefix}.message exceeds 300 chars (${f.message.length})` });
      }

      // AC-S9: suggestion
      if (typeof f.suggestion !== 'string' || f.suggestion.trim() === '') {
        violations.push({ code: 'AC-S9', message: `${prefix}.suggestion must be a non-empty string` });
      } else if (f.suggestion.length > 300) {
        violations.push({ code: 'AC-S9', message: `${prefix}.suggestion exceeds 300 chars (${f.suggestion.length})` });
      }
    });
  }

  return { passed: violations.length === 0, violations };
}

export { validateSchema, ALLOWED_SEVERITIES, ALLOWED_CATEGORIES, ALLOWED_QUALITIES };
