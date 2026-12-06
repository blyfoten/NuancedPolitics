// Shared in-memory topics data store
// Both topicRoutes, adminRoutes, and authRoutes (for user data export/deletion) import from here

const topicsData = {
  global: [
    {
      id: 1,
      title: "Climate Change",
      description: "Should governments enforce binding global carbon pricing to accelerate the energy transition?",
      arguments: [
        {
          id: 1,
          content: "A uniform carbon price internalizes environmental externalities and sends a predictable market signal for clean energy R&D without requiring governments to pick technological winners.",
          side: "for",
          username: "PolicyAnalyst",
          authorId: null,
          votes: 14,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString()
        },
        {
          id: 2,
          content: "Without carefully designed border rebates and household dividends, aggressive carbon taxes risk raising energy costs disproportionately on lower-income households and developing economies.",
          side: "against",
          username: "PragmaticCivic",
          authorId: null,
          votes: 11,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString()
        }
      ]
    },
    { id: 2, title: "Cryptocurrencies", description: "Debate on the future of digital currencies and central bank regulation worldwide.", arguments: [] }
  ],
  national: [
    { id: 1, title: "Healthcare Reform", description: "What should be done about the national healthcare situation?", arguments: [] },
    { id: 2, title: "Education System", description: "Discuss the state of our education system.", arguments: [] }
  ],
  local: [
    { id: 1, title: "Public Transport", description: "Enhancements on local transportation systems.", arguments: [] },
    { id: 2, title: "Local Elections", description: "Discuss candidates and policies for the upcoming elections.", arguments: [] }
  ]
};

/**
 * Get all titles across all scopes (used to avoid generating duplicates)
 */
function getAllTitles() {
  const titles = [];
  for (const scope of Object.keys(topicsData)) {
    for (const topic of topicsData[scope]) {
      titles.push(topic.title);
    }
  }
  return titles;
}

/**
 * Get the next available ID for a scope
 */
function getNextId(scope) {
  if (!topicsData[scope] || topicsData[scope].length === 0) return 1;
  return Math.max(...topicsData[scope].map(t => t.id)) + 1;
}

/**
 * Match whether an argument belongs to a given user (by authorId or public username).
 */
function isAuthoredBy(arg, userId, username) {
  const uid = userId ? String(userId) : null;
  if (uid && arg.authorId && String(arg.authorId) === uid) {
    return true;
  }
  if (username && arg.username && arg.username === username) {
    return true;
  }
  return false;
}

/**
 * Collect all opinions/arguments stated by a specific user across all scopes.
 */
function getUserArguments(userId, username) {
  const results = [];
  for (const scope of Object.keys(topicsData)) {
    for (const topic of topicsData[scope]) {
      for (const arg of topic.arguments) {
        if (isAuthoredBy(arg, userId, username)) {
          results.push({
            scope,
            topicId: topic.id,
            topicTitle: topic.title,
            id: arg.id,
            side: arg.side,
            content: arg.content,
            votes: arg.votes,
            createdAt: arg.createdAt
          });
        }
      }
    }
  }
  return results;
}

/**
 * Permanently remove all opinions/arguments authored by a specific user across all scopes.
 */
function deleteUserArguments(userId, username) {
  let deletedCount = 0;
  for (const scope of Object.keys(topicsData)) {
    for (const topic of topicsData[scope]) {
      const before = topic.arguments.length;
      topic.arguments = topic.arguments.filter(arg => !isAuthoredBy(arg, userId, username));
      deletedCount += before - topic.arguments.length;
    }
  }
  return deletedCount;
}

module.exports = {
  topicsData,
  getAllTitles,
  getNextId,
  getUserArguments,
  deleteUserArguments
};
