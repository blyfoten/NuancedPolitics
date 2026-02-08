import React, { useState, useCallback } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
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

  const updateTopics = useCallback((newTopics) => {
    setTopics(newTopics);
  }, []);

  return (
    <div className="np-main">
      <div className="np-hero">
        <Container>
          <h1>Welcome to NuancedPolitics</h1>
          <p>
            Explore and engage in structured political debates. Choose a scope,
            dive into topics, and share your perspective.
          </p>
        </Container>
      </div>

      <Container className="np-content">
        <div className="mb-4">
          <ScopeSelector currentScope={currentScope} onScopeChange={handleScopeChange} />
        </div>

        <Row>
          <Col lg={8} className="mb-4">
            <TopicList scope={currentScope} topics={topics} updateTopics={updateTopics} />
          </Col>
          <Col lg={4} className="mb-4">
            <AddTopicForm scope={currentScope} onTopicAdded={handleTopicAdded} />
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default HomePage;
