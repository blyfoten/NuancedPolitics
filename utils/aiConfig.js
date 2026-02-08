const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'data', 'aiConfig.json');

// Default prompts and settings per task
const DEFAULTS = {
  summarize: {
    model: 'gpt-4o-mini',
    temperature: 0.3,
    prompt: `You are an impartial political debate analyst. Analyze the following debate on "{{topicTitle}}".

ARGUMENTS IN FAVOR:
{{forText}}

ARGUMENTS AGAINST:
{{againstText}}

Respond ONLY with valid JSON in this exact format, no markdown:
{
  "forBullets": ["bullet 1", "bullet 2", "bullet 3"],
  "againstBullets": ["bullet 1", "bullet 2", "bullet 3"],
  "verdict": 50
}

Rules:
- forBullets: 1-3 concise bullet points summarizing the strongest arguments IN FAVOR. If none exist, return an empty array.
- againstBullets: 1-3 concise bullet points summarizing the strongest arguments AGAINST. If none exist, return an empty array.
- verdict: A number 0-100. 0 means the "in favor" side is overwhelmingly stronger. 100 means the "against" side is overwhelmingly stronger. 50 means balanced. Base this on argument quality and persuasiveness, not just quantity.
- Keep bullets under 20 words each.`
  },

  generateTopics: {
    model: 'gpt-4o-mini',
    temperature: 0.9,
    prompt: `Generate {{count}} unique, thought-provoking political debate topics for the "{{scope}}" scope.

These topics should be:
- Genuinely divisive with strong arguments on both sides
- Currently relevant and popular
- Suitable for structured debate
- NOT any of these existing topics: {{existingTitles}}

Respond ONLY with valid JSON array, no markdown:
[
  { "title": "Short Topic Title", "description": "A 1-2 sentence description framing the debate question." }
]

Return exactly {{count}} topics.`
  },

  generateArguments: {
    model: 'gpt-4o-mini',
    temperature: 1.0,
    prompt: `Generate {{count}} arguments {{side}} the topic: "{{topicTitle}}"

Each argument should sound like it was written by a DIFFERENT type of person. Vary the style dramatically:
- Some academic and data-driven with statistics
- Some casual and conversational, like a social media post
- Some passionate and emotional, from personal experience
- Some pragmatic and policy-focused
- Some philosophical or ethical in reasoning
- Some brief and punchy, others more detailed
- Vary education levels, age perspectives, cultural backgrounds

Respond ONLY with valid JSON array, no markdown:
[
  { "content": "The argument text here" }
]

Return exactly {{count}} arguments. Each should feel authentically different.`
  }
};

// In-memory config (loaded from file or defaults)
let config = null;

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
      const saved = JSON.parse(raw);
      // Merge saved over defaults so new default fields are always available
      config = {};
      for (const task of Object.keys(DEFAULTS)) {
        config[task] = { ...DEFAULTS[task], ...(saved[task] || {}) };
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
  config[task] = { ...config[task], ...settings };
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
