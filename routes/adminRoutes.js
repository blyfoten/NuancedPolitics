const express = require('express');
const router = express.Router();
const { topicsData, getAllTitles, getNextId } = require('../data/topicsStore');
const { generateTopics, generateArguments } = require('../utils/aiGenerator');
const { summarizeDebate } = require('../utils/summarizer');
const { getAllConfig, updateConfig, resetConfig } = require('../utils/aiConfig');
const { detectCliProviders, runHeadlessPrompt } = require('../utils/aiRunner');

// ─── Dashboard Stats ────────────────────────────────────────────────

router.get('/stats', (req, res) => {
  const stats = {};
  for (const scope of Object.keys(topicsData)) {
    const topics = topicsData[scope];
    let totalArgs = 0;
    let forArgs = 0;
    let againstArgs = 0;
    for (const topic of topics) {
      totalArgs += topic.arguments.length;
      forArgs += topic.arguments.filter(a => a.side === 'for').length;
      againstArgs += topic.arguments.filter(a => a.side === 'against').length;
    }
    stats[scope] = {
      topicCount: topics.length,
      argumentCount: totalArgs,
      forCount: forArgs,
      againstCount: againstArgs
    };
  }
  res.json(stats);
});

// ─── Headless CLI Providers ─────────────────────────────────────────

router.get('/ai-providers', (req, res) => {
  res.json(detectCliProviders());
});

router.post('/ai-providers/test', async (req, res) => {
  const { provider = 'auto', model = '', effort = 'low' } = req.body || {};

  try {
    const result = await runHeadlessPrompt({
      prompt: 'Reply ONLY with JSON: {"ok": true, "message": "Headless CLI connected"}',
      provider,
      model,
      effort,
      jsonSchema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          message: { type: 'string' }
        },
        required: ['ok', 'message']
      },
      timeoutMs: 30000
    });

    res.json({
      ok: true,
      provider: result.provider,
      durationMs: result.durationMs,
      reply: result.data?.message || result.text
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message
    });
  }
});

// ─── AI Topic Generation ────────────────────────────────────────────

router.post('/generate-topics', async (req, res) => {
  const { count = 3, scope = 'global' } = req.body;

  if (!topicsData[scope]) {
    return res.status(400).json({ message: 'Invalid scope' });
  }

  const numTopics = Math.max(1, Math.min(10, parseInt(count, 10) || 3));
  const existingTitles = getAllTitles();

  try {
    const { items: generated, provider, durationMs } = await generateTopics(numTopics, scope, existingTitles);

    const inserted = [];
    for (const t of generated) {
      const newTopic = {
        id: getNextId(scope),
        title: t.title,
        description: t.description,
        arguments: []
      };
      topicsData[scope].push(newTopic);
      inserted.push(newTopic);
    }

    res.json({
      message: `Generated ${inserted.length} topics via ${provider} CLI`,
      provider,
      durationMs,
      topics: inserted
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate topics: ' + error.message });
  }
});

// ─── AI Argument Generation ─────────────────────────────────────────

router.post('/generate-arguments', async (req, res) => {
  const { scope, topicId, count = 3 } = req.body;

  if (!topicsData[scope]) {
    return res.status(400).json({ message: 'Invalid scope' });
  }

  const topic = topicsData[scope].find(t => t.id === parseInt(topicId, 10));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  const numArgs = Math.max(1, Math.min(10, parseInt(count, 10) || 3));

  try {
    // Generate for both sides in parallel via headless CLI
    const [forResult, againstResult] = await Promise.all([
      generateArguments(topic.title, numArgs, 'for'),
      generateArguments(topic.title, numArgs, 'against')
    ]);

    const inserted = { for: [], against: [] };

    for (const arg of forResult.items) {
      const nextId = topic.arguments.length + 1;
      const newArg = {
        id: nextId,
        content: arg.content,
        side: 'for',
        username: `AI (${forResult.provider})`,
        votes: 0,
        createdAt: new Date().toISOString()
      };
      topic.arguments.push(newArg);
      inserted.for.push(newArg);
    }

    for (const arg of againstResult.items) {
      const nextId = topic.arguments.length + 1;
      const newArg = {
        id: nextId,
        content: arg.content,
        side: 'against',
        username: `AI (${againstResult.provider})`,
        votes: 0,
        createdAt: new Date().toISOString()
      };
      topic.arguments.push(newArg);
      inserted.against.push(newArg);
    }

    res.json({
      message: `Generated ${inserted.for.length} for and ${inserted.against.length} against arguments via ${forResult.provider} CLI`,
      provider: forResult.provider,
      arguments: inserted
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate arguments: ' + error.message });
  }
});

// ─── AI Config ──────────────────────────────────────────────────────

router.get('/ai-config', (req, res) => {
  res.json(getAllConfig());
});

router.put('/ai-config/:task', (req, res) => {
  const { task } = req.params;
  const { provider, model, effort, prompt } = req.body;

  try {
    const settings = {};
    if (provider !== undefined) settings.provider = provider;
    if (model !== undefined) settings.model = model;
    if (effort !== undefined) settings.effort = effort;
    if (prompt !== undefined) settings.prompt = prompt;

    const updated = updateConfig(task, settings);
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/ai-config/:task/reset', (req, res) => {
  const { task } = req.params;
  try {
    const defaults = resetConfig(task);
    res.json(defaults);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─── Moderation ─────────────────────────────────────────────────────

// Get all topics (for moderation listing)
router.get('/topics', (req, res) => {
  const all = {};
  for (const scope of Object.keys(topicsData)) {
    all[scope] = topicsData[scope].map(t => ({
      id: t.id,
      title: t.title,
      description: t.description,
      argumentCount: t.arguments.length,
      forCount: t.arguments.filter(a => a.side === 'for').length,
      againstCount: t.arguments.filter(a => a.side === 'against').length
    }));
  }
  res.json(all);
});

// Get arguments for a topic (moderation detail)
router.get('/topics/:scope/:id/arguments', (req, res) => {
  const { scope, id } = req.params;
  if (!topicsData[scope]) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const topic = topicsData[scope].find(t => t.id === parseInt(id, 10));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  res.json(topic.arguments);
});

// Delete a topic
router.delete('/topics/:scope/:id', (req, res) => {
  const { scope, id } = req.params;
  if (!topicsData[scope]) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const idx = topicsData[scope].findIndex(t => t.id === parseInt(id, 10));
  if (idx === -1) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  topicsData[scope].splice(idx, 1);
  res.json({ message: 'Topic deleted' });
});

// Delete an argument from a topic
router.delete('/topics/:scope/:id/arguments/:argId', (req, res) => {
  const { scope, id, argId } = req.params;
  if (!topicsData[scope]) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const topic = topicsData[scope].find(t => t.id === parseInt(id, 10));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  const argIdx = topic.arguments.findIndex(a => a.id === parseInt(argId, 10));
  if (argIdx === -1) {
    return res.status(404).json({ message: 'Argument not found' });
  }

  topic.arguments.splice(argIdx, 1);
  res.json({ message: 'Argument deleted' });
});

// Force re-summarize a topic
router.post('/topics/:scope/:id/re-summarize', async (req, res) => {
  const { scope, id } = req.params;
  if (!topicsData[scope]) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const topic = topicsData[scope].find(t => t.id === parseInt(id, 10));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  const forArgs = topic.arguments.filter(a => a.side === 'for');
  const againstArgs = topic.arguments.filter(a => a.side === 'against');

  if (forArgs.length === 0 && againstArgs.length === 0) {
    return res.json({ forBullets: [], againstBullets: [], verdict: 50, empty: true });
  }

  try {
    const summary = await summarizeDebate(topic.title, forArgs, againstArgs);
    if (!summary) {
      return res.status(500).json({ message: 'Failed to generate summary' });
    }
    res.json(summary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
