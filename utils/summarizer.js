const OpenAI = require('openai');
const { getConfig } = require('./aiConfig');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Replace template placeholders like {{key}} in a prompt string
 */
function fillPrompt(template, vars) {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }
  return result;
}

/**
 * Generates a debate summary and verdict from arguments.
 * Reads model/prompt/temperature from aiConfig dynamically.
 * Returns { forBullets: string[], againstBullets: string[], verdict: number }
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
    const response = await openai.chat.completions.create({
      model: cfg.model,
      messages: [{ role: 'user', content: prompt }],
      temperature: cfg.temperature,
      max_tokens: 500
    });

    const content = response.choices[0].message.content.trim();
    const cleaned = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const parsed = JSON.parse(cleaned);

    return {
      forBullets: Array.isArray(parsed.forBullets) ? parsed.forBullets.slice(0, 3) : [],
      againstBullets: Array.isArray(parsed.againstBullets) ? parsed.againstBullets.slice(0, 3) : [],
      verdict: Math.max(0, Math.min(100, parseInt(parsed.verdict) || 50))
    };
  } catch (error) {
    console.error('Error generating AI summary:', error.message);
    return null;
  }
};

module.exports = { summarizeDebate };
