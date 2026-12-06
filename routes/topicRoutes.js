const express = require('express');
const router = express.Router();
const { topicsData, getNextId } = require('../data/topicsStore');
const { summarizeDebate } = require('../utils/summarizer');
const { optionalAuth } = require('../middleware/auth');

// Get all topics for a scope
router.get('/:scope', (req, res) => {
  const { scope } = req.params;
  const topics = topicsData[scope];
  if (!topics) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  res.json(topics);
});

// Get a single topic by scope and id
router.get('/:scope/:id', (req, res) => {
  const { scope, id } = req.params;
  const topics = topicsData[scope];
  if (!topics) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const topic = topics.find(t => t.id === parseInt(id));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  res.json(topic);
});

// Create a new topic
router.post('/', (req, res) => {
  const { title, description, scope } = req.body;
  if (!title || !description || !scope) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  if (!topicsData[scope]) {
    return res.status(400).json({ message: 'Invalid scope' });
  }

  const newTopic = {
    id: getNextId(scope),
    title,
    description,
    arguments: []
  };

  topicsData[scope].push(newTopic);
  res.status(201).json(newTopic);
});

// Add an argument to a topic
router.post('/:scope/:id/arguments', optionalAuth, (req, res) => {
  const { scope, id } = req.params;
  const { content, side, username } = req.body;

  if (!content || !side) {
    return res.status(400).json({ message: 'Content and side (for/against) are required' });
  }

  if (side !== 'for' && side !== 'against') {
    return res.status(400).json({ message: 'Side must be "for" or "against"' });
  }

  const topics = topicsData[scope];
  if (!topics) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const topic = topics.find(t => t.id === parseInt(id, 10));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  const maxId = topic.arguments.reduce((acc, a) => Math.max(acc, a.id || 0), 0);
  const newArgument = {
    id: maxId + 1,
    content,
    side,
    username: username || 'Anonymous',
    authorId: req.user?.id ? String(req.user.id) : null,
    votes: 0,
    createdAt: new Date().toISOString()
  };

  topic.arguments.push(newArgument);
  res.status(201).json(newArgument);
});

// Vote on an argument (thumbs up / thumbs down)
router.post('/:scope/:id/arguments/:argId/vote', (req, res) => {
  const { scope, id, argId } = req.params;
  const { direction, previousVote } = req.body;
  // direction: 'up', 'down', or 'undo'
  // previousVote: 'up', 'down', or null (what the user had before)

  const topics = topicsData[scope];
  if (!topics) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const topic = topics.find(t => t.id === parseInt(id));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  const arg = topic.arguments.find(a => a.id === parseInt(argId));
  if (!arg) {
    return res.status(404).json({ message: 'Argument not found' });
  }

  // Undo the previous vote first
  if (previousVote === 'up') {
    arg.votes -= 1;
  } else if (previousVote === 'down') {
    arg.votes += 1;
  }

  // Apply new vote (unless undoing)
  if (direction === 'up') {
    arg.votes += 1;
  } else if (direction === 'down') {
    arg.votes -= 1;
  }
  // direction === 'undo' means we just removed the previous vote above

  res.json({ id: arg.id, votes: arg.votes });
});

// Generate AI summary for a topic's debate
router.get('/:scope/:id/summary', async (req, res) => {
  const { scope, id } = req.params;
  const topics = topicsData[scope];
  if (!topics) {
    return res.status(404).json({ message: 'Scope not found' });
  }

  const topic = topics.find(t => t.id === parseInt(id));
  if (!topic) {
    return res.status(404).json({ message: 'Topic not found' });
  }

  const forArgs = topic.arguments.filter(a => a.side === 'for');
  const againstArgs = topic.arguments.filter(a => a.side === 'against');

  if (forArgs.length === 0 && againstArgs.length === 0) {
    return res.json({
      forBullets: [],
      againstBullets: [],
      verdict: 50,
      empty: true
    });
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
