import React, { useState, useCallback, useMemo } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import TopicList from './TopicList';
import ScopeSelector from './ScopeSelector';
import AddTopicForm from './AddTopicForm';
import { IconSearch, IconSparkles } from './Icons';

function HomePage() {
  const [currentScope, setCurrentScope] = useState('global');
  const [topics, setTopics] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');

  const handleScopeChange = (scope) => {
    setCurrentScope(scope);
    setSearchQuery('');
  };

  const handleTopicAdded = (newTopic) => {
    setTopics((prevTopics) => [...prevTopics, newTopic]);
  };

  const updateTopics = useCallback((newTopics) => {
    setTopics(newTopics);
  }, []);

  const stats = useMemo(() => {
    let totalArgs = 0;
    let forArgs = 0;
    let againstArgs = 0;
    for (const t of topics) {
      const args = t.arguments || [];
      totalArgs += args.length;
      forArgs += args.filter((a) => a.side === 'for').length;
      againstArgs += args.filter((a) => a.side === 'against').length;
    }
    return { topicCount: topics.length, totalArgs, forArgs, againstArgs };
  }, [topics]);

  return (
    <div>
      <section className="np-hero" aria-label="Introduction">
        <Container>
          <div className="np-hero-eyebrow">
            <IconSparkles size={14} />
            Headless CLI AI Synthesis &bull; Structured Civic Discourse
          </div>
          <h1>Debate complex issues with clarity and balance.</h1>
          <p>
            Explore global, national, and local policy questions side by side. Weigh arguments
            in favor and against, vote on reasoning quality, and review impartial AI synthesis.
          </p>
          <div className="np-hero-metrics">
            <div className="np-hero-metric">
              <strong>{stats.topicCount}</strong>
              <span>{currentScope} topics</span>
            </div>
            <div className="np-hero-metric">
              <strong>{stats.totalArgs}</strong>
              <span>Arguments</span>
            </div>
            <div className="np-hero-metric">
              <strong>{stats.forArgs} / {stats.againstArgs}</strong>
              <span>For / Against</span>
            </div>
          </div>
        </Container>
      </section>

      <Container className="np-content">
        <div className="np-toolbar">
          <ScopeSelector currentScope={currentScope} onScopeChange={handleScopeChange} />

          {/* HTML5 <search> landmark + <datalist> autocomplete */}
          <search className="np-search-bar" aria-label="Filter debates">
            <div className="np-search-input-wrap">
              <span className="np-search-icon">
                <IconSearch size={15} />
              </span>
              <input
                type="search"
                className="np-search-input"
                list="topic-suggestions"
                placeholder={`Filter ${currentScope} topics...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Filter debate topics"
              />
              <datalist id="topic-suggestions">
                {topics.map((t) => (
                  <option key={t.id} value={t.title} />
                ))}
              </datalist>
            </div>
            <select
              className="np-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort topics"
            >
              <option value="default">Featured</option>
              <option value="most-active">Most Active</option>
              <option value="newest">Newest</option>
              <option value="alpha">A &ndash; Z</option>
            </select>
          </search>
        </div>

        <Row>
          <Col lg={8} className="mb-4">
            <TopicList
              scope={currentScope}
              topics={topics}
              updateTopics={updateTopics}
              searchQuery={searchQuery}
              sortBy={sortBy}
            />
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
