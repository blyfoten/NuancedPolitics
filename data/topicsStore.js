// Shared in-memory topics data store
// Both topicRoutes and adminRoutes import from here so they share the same data

const topicsData = {
  global: [
    { id: 1, title: "Climate Change", description: "Discuss on global warming and environmental policies.", arguments: [] },
    { id: 2, title: "Cryptocurrencies", description: "Debate on the future of digital currencies worldwide.", arguments: [] }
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

module.exports = { topicsData, getAllTitles, getNextId };
