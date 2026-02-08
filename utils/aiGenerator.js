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
 * Generate N debate topics for a given scope.
 * Returns array of { title, description }
 */
async function generateTopics(count, scope, existingTitles = []) {
  const cfg = getConfig('generateTopics');

  const prompt = fillPrompt(cfg.prompt, {
    count: String(count),
    scope,
    existingTitles: existingTitles.length > 0 ? existingTitles.join(', ') : '(none)'
  });

  try {
    const response = await openai.chat.completions.create({
      model: cfg.model,
      messages: [{ role: 'user', content: prompt }],
      temperature: cfg.temperature,
      max_tokens: 1500
    });

    const content = response.choices[0].message.content.trim();
    // Strip markdown code fences if present
    const cleaned = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const topics = JSON.parse(cleaned);

    if (!Array.isArray(topics)) {
      throw new Error('Response is not an array');
    }

    return topics.slice(0, count).map(t => ({
      title: t.title || 'Untitled',
      description: t.description || ''
    }));
  } catch (error) {
    console.error('Error generating topics:', error.message);
    throw error;
  }
}

/**
 * Generate N arguments for one side of a topic.
 * side: 'for' or 'against'
 * Returns array of { content }
 */
async function generateArguments(topicTitle, count, side) {
  const cfg = getConfig('generateArguments');

  const sideLabel = side === 'for' ? 'in favor of' : 'against';
  const prompt = fillPrompt(cfg.prompt, {
    count: String(count),
    side: sideLabel,
    topicTitle
  });

  try {
    const response = await openai.chat.completions.create({
      model: cfg.model,
      messages: [{ role: 'user', content: prompt }],
      temperature: cfg.temperature,
      max_tokens: 2000
    });

    const content = response.choices[0].message.content.trim();
    const cleaned = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const args = JSON.parse(cleaned);

    if (!Array.isArray(args)) {
      throw new Error('Response is not an array');
    }

    return args.slice(0, count).map(a => ({
      content: a.content || ''
    }));
  } catch (error) {
    console.error('Error generating arguments:', error.message);
    throw error;
  }
}

module.exports = { generateTopics, generateArguments };
