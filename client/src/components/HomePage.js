import React, { useState } from 'react';
import TopicList from './TopicList';
import ScopeSelector from './ScopeSelector';
import AddTopicForm from './AddTopicForm';

function HomePage() {
  const [currentScope, setCurrentScope] = useState('global');
  const [topics, setTopics] = useState([]);

  const handleScopeChange = (scope) => {
    setCurrentScope(scope);
  };

  const handleTopicAdded = (newTopic) => {
    setTopics(prevTopics => [...prevTopics, newTopic]);
  };

  const updateTopics = (newTopics) => {
    setTopics(newTopics);
  };

  return (
    <div className="container">
      <h1>Welcome to NuancedPolitics</h1>
      <p>Explore and engage in structured political debates across various scopes.</p>
      <ScopeSelector onScopeChange={handleScopeChange} />
      <AddTopicForm scope={currentScope} onTopicAdded={handleTopicAdded} />
      <TopicList scope={currentScope} topics={topics} updateTopics={updateTopics} />
    </div>
  );
}

export default HomePage;
