const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'data', 'aiConfig.json');

const LEGACY_OPENAI_MODELS = new Set([
  'gpt-4o-mini',
  'gpt-4o',
  'gpt-4-turbo',
  'gpt-3.5-turbo'
]);

// Default prompts and headless CLI settings per task
const DEFAULTS = {
  summarize: {
    provider: 'auto',
    model: '',
    effort: 'low',
    prompt: `You are an impartial political debate analyst. Analyze the following debate on "{{topicTitle}}".

ARGUMENTS IN FAVOR:
{{forText}}

ARGUMENTS AGAINST:
{{againstText}}

Respond ONLY with valid JSON matching this schema:
{
  "forBullets": ["bullet 1", "bullet 2", "bullet 3"],
  "againstBullets": ["bullet 1", "bullet 2", "bullet 3"],
  "verdict": 50
}

Rules:
- forBullets: 1-3 concise bullet points summarizing the strongest arguments IN FAVOR. If none exist, return an empty array.
- againstBullets: 1-3 concise bullet points summarizing the strongest arguments AGAINST. If none exist, return an empty array.
- verdict: An integer 0-100. 0 means the "in favor" side is overwhelmingly stronger. 100 means the "against" side is overwhelmingly stronger. 50 means balanced. Base this on argument quality and persuasiveness, not just quantity.
- Keep bullets under 20 words each.`
  },

  generateTopics: {
    provider: 'auto',
    model: '',
    effort: 'low',
    prompt: `Generate {{count}} unique, thought-provoking political debate topics for the "{{scope}}" scope.

These topics should be:
- Genuinely divisive with strong arguments on both sides
- Currently relevant and timely
- Suitable for structured debate
- NOT any of these existing topics: {{existingTitles}}

Respond ONLY with valid JSON matching this schema:
{
  "topics": [
    { "title": "Short Topic Title", "description": "A 1-2 sentence description framing the debate question." }
  ]
}

Return exactly {{count}} topics.`
  },

  generateArguments: {
    provider: 'auto',
    model: '',
    effort: 'low',
    prompt: `Generate {{count}} arguments {{side}} the topic: "{{topicTitle}}"

Each argument should sound like it was written by a DIFFERENT type of person. Vary the style dramatically:
- Some academic and data-driven with statistics
- Some casual and conversational, like a social media post
- Some passionate and emotional, from personal experience
- Some pragmatic and policy-focused
- Some philosophical or ethical in reasoning
- Some brief and punchy, others more detailed
- Vary education levels, age perspectives, cultural backgrounds

Respond ONLY with valid JSON matching this schema:
{
  "arguments": [
    { "content": "The argument text here" }
  ]
}

Return exactly {{count}} arguments. Each should feel authentically different.`
  }
};

// In-memory config (loaded from file or defaults)
let config = null;

function sanitizeTaskConfig(task, rawTaskCfg) {
  const merged = { ...DEFAULTS[task], ...(rawTaskCfg || {}) };

  // Migrate legacy OpenAI model names to empty (use CLI default model)
  if (LEGACY_OPENAI_MODELS.has(merged.model)) {
    merged.model = '';
  }

  if (!['auto', 'agy', 'claude'].includes(merged.provider)) {
    merged.provider = 'auto';
  }

  if (!['low', 'medium', 'high'].includes(merged.effort)) {
    merged.effort = 'low';
  }

  // Drop obsolete OpenAI-only temperature field if carried over
  delete merged.temperature;

  return merged;
}

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
      const saved = JSON.parse(raw);
      config = {};
      for (const task of Object.keys(DEFAULTS)) {
        config[task] = sanitizeTaskConfig(task, saved[task]);
      }
    } else {
      config = JSON.parse(JSON.stringify(DEFAULTS));
    }
  } catch (err) {
    console.error('Error loading AI config, using defaults:', err.message);
    config = JSON.parse(JSON.stringify(DEFAULTS));
  }
}

function saveConfig() {
  try {
    const dir = path.dirname(CONFIG_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving AI config:', err.message);
  }
}

function getConfig(task) {
  if (!config) loadConfig();
  return config[task] || DEFAULTS[task] || null;
}

function getAllConfig() {
  if (!config) loadConfig();
  return config;
}

function updateConfig(task, settings) {
  if (!config) loadConfig();
  if (!DEFAULTS[task]) {
    throw new Error(`Unknown task: ${task}`);
  }
  config[task] = sanitizeTaskConfig(task, { ...config[task], ...settings });
  saveConfig();
  return config[task];
}

function resetConfig(task) {
  if (!config) loadConfig();
  if (!DEFAULTS[task]) {
    throw new Error(`Unknown task: ${task}`);
  }
  config[task] = JSON.parse(JSON.stringify(DEFAULTS[task]));
  saveConfig();
  return config[task];
}

function getDefaults(task) {
  return DEFAULTS[task] || null;
}

module.exports = { getConfig, getAllConfig, updateConfig, resetConfig, getDefaults };
