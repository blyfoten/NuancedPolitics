const { getConfig } = require('./aiConfig');
const { runHeadlessPrompt, extractJsonFromText } = require('./aiRunner');

const TOPICS_SCHEMA = {
  type: 'object',
  properties: {
    topics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' }
        },
        required: ['title', 'description']
      }
    }
  },
  required: ['topics']
};

const ARGUMENTS_SCHEMA = {
  type: 'object',
  properties: {
    arguments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          content: { type: 'string' }
        },
        required: ['content']
      }
    }
  },
  required: ['arguments']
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
 * Generate N debate topics for a given scope via headless `agy` or `claude` CLI.
 * Returns { items: Array<{ title, description }>, provider: string, durationMs: number }
 */
async function generateTopics(count, scope, existingTitles = []) {
  const cfg = getConfig('generateTopics');

  const prompt = fillPrompt(cfg.prompt, {
    count: String(count),
    scope,
    existingTitles: existingTitles.length > 0 ? existingTitles.join(', ') : '(none)'
  });

  try {
    const result = await runHeadlessPrompt({
      prompt,
      provider: cfg.provider,
      model: cfg.model,
      effort: cfg.effort,
      jsonSchema: TOPICS_SCHEMA
    });

    const parsed = result.data || extractJsonFromText(result.text);
    const topics = Array.isArray(parsed) ? parsed : parsed?.topics;

    if (!Array.isArray(topics)) {
      throw new Error('Response does not contain a topics array');
    }

    const items = topics.slice(0, count).map((t) => ({
      title: t.title || 'Untitled',
      description: t.description || ''
    }));

    return {
      items,
      provider: result.provider,
      durationMs: result.durationMs
    };
  } catch (error) {
    console.error('Error generating topics:', error.message);
    throw error;
  }
}

/**
 * Generate N arguments for one side of a topic via headless `agy` or `claude` CLI.
 * side: 'for' or 'against'
 * Returns { items: Array<{ content }>, provider: string, durationMs: number }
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
    const result = await runHeadlessPrompt({
      prompt,
      provider: cfg.provider,
      model: cfg.model,
      effort: cfg.effort,
      jsonSchema: ARGUMENTS_SCHEMA
    });

    const parsed = result.data || extractJsonFromText(result.text);
    const args = Array.isArray(parsed) ? parsed : parsed?.arguments;

    if (!Array.isArray(args)) {
      throw new Error('Response does not contain an arguments array');
    }

    const items = args.slice(0, count).map((a) => ({
      content: a.content || ''
    }));

    return {
      items,
      provider: result.provider,
      durationMs: result.durationMs
    };
  } catch (error) {
    console.error('Error generating arguments:', error.message);
    throw error;
  }
}

module.exports = { generateTopics, generateArguments };
