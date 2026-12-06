const { getConfig } = require('./aiConfig');
const { runHeadlessPrompt, extractJsonFromText } = require('./aiRunner');

const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    forBullets: {
      type: 'array',
      items: { type: 'string' }
    },
    againstBullets: {
      type: 'array',
      items: { type: 'string' }
    },
    verdict: {
      type: 'integer',
      minimum: 0,
      maximum: 100
    }
  },
  required: ['forBullets', 'againstBullets', 'verdict']
};

/**
 * Replace template placeholders like {{key}} in a prompt string
 */
function fillPrompt(template, vars) {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), () => String(value));
  }
  return result;
}

/**
 * Generates a debate summary and verdict from arguments using headless `agy` or `claude` CLI.
 * Returns { forBullets: string[], againstBullets: string[], verdict: number, provider: string, durationMs: number }
 * verdict: 0 = fully in favor, 100 = fully against
 */
const summarizeDebate = async (topicTitle, forArguments, againstArguments) => {
  if (forArguments.length === 0 && againstArguments.length === 0) {
    return null;
  }

  const cfg = getConfig('summarize');

  const forText = forArguments.map((a, i) => `${i + 1}. ${a.content}`).join('\n');
  const againstText = againstArguments.map((a, i) => `${i + 1}. ${a.content}`).join('\n');

  const prompt = fillPrompt(cfg.prompt, {
    topicTitle,
    forText: forText || '(none yet)',
    againstText: againstText || '(none yet)'
  });

  try {
    const result = await runHeadlessPrompt({
      prompt,
      provider: cfg.provider,
      model: cfg.model,
      effort: cfg.effort,
      jsonSchema: SUMMARY_SCHEMA
    });

    const parsed = result.data || extractJsonFromText(result.text);

    return {
      forBullets: Array.isArray(parsed.forBullets) ? parsed.forBullets.slice(0, 3) : [],
      againstBullets: Array.isArray(parsed.againstBullets) ? parsed.againstBullets.slice(0, 3) : [],
      verdict: Math.max(0, Math.min(100, parseInt(parsed.verdict, 10) || 50)),
      provider: result.provider,
      durationMs: result.durationMs
    };
  } catch (error) {
    console.error('Error generating AI summary:', error.message);
    return null;
  }
};

module.exports = { summarizeDebate };
