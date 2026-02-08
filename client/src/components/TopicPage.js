import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Container, Badge, Form } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

function TopicPage() {
  const { scope, id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newArgument, setNewArgument] = useState('');
  const [activeSide, setActiveSide] = useState('for');
  const [submitting, setSubmitting] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  // AI Summary state
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Track which arguments the user has voted on (local session)
  const [voted, setVoted] = useState({});

  useEffect(() => {
    const fetchTopic = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`/api/topics/${scope}/${id}`);
        setTopic(response.data);
      } catch (error) {
        console.error('Error fetching topic:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTopic();
  }, [scope, id]);

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const response = await axios.get(`/api/topics/${scope}/${id}/summary`);
      setSummary(response.data);
    } catch (error) {
      console.error('Error fetching summary:', error);
    } finally {
      setSummaryLoading(false);
    }
  }, [scope, id]);

  // Fetch summary when topic loads and has arguments
  useEffect(() => {
    if (topic && topic.arguments && topic.arguments.length > 0) {
      fetchSummary();
    }
  }, [topic?.arguments?.length, fetchSummary]);

  const handleSubmitArgument = async (e) => {
    e.preventDefault();
    if (!newArgument.trim()) return;

    setSubmitting(true);
    try {
      const response = await axios.post(`/api/topics/${scope}/${id}/arguments`, {
        content: newArgument,
        side: activeSide,
        username: user?.username || 'Anonymous'
      });
      const updatedTopic = {
        ...topic,
        arguments: [...(topic.arguments || []), response.data]
      };
      setTopic(updatedTopic);
      setNewArgument('');

      // Re-fetch AI summary after posting
      setTimeout(() => fetchSummary(), 300);
    } catch (error) {
      console.error('Error adding argument:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (argId, direction) => {
    // direction: 'up' or 'down'
    const voteKey = `${argId}`;
    const currentVote = voted[voteKey]; // 'up', 'down', or undefined

    // If clicking the same direction again, undo the vote
    const newDirection = currentVote === direction ? 'undo' : direction;

    try {
      const response = await axios.post(`/api/topics/${scope}/${id}/arguments/${argId}/vote`, {
        direction: newDirection,
        previousVote: currentVote || null
      });

      // Update the argument in topic state
      const updatedArgs = topic.arguments.map(a =>
        a.id === argId ? { ...a, votes: response.data.votes } : a
      );
      setTopic({ ...topic, arguments: updatedArgs });

      // Track the vote
      if (newDirection === 'undo') {
        const newVoted = { ...voted };
        delete newVoted[voteKey];
        setVoted(newVoted);
      } else {
        setVoted({ ...voted, [voteKey]: direction });
      }
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  if (loading) {
    return (
      <div className="np-main">
        <Container className="np-content">
          <div className="np-empty"><p>Loading topic...</p></div>
        </Container>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="np-main">
        <Container className="np-content">
          <div className="np-empty">
            <div className="np-empty-icon">&#128533;</div>
            <p>Topic not found.</p>
            <button className="np-btn-outline" onClick={() => navigate('/')}>Back to Home</button>
          </div>
        </Container>
      </div>
    );
  }

  const forArgs = (topic.arguments || []).filter(a => a.side === 'for');
  const againstArgs = (topic.arguments || []).filter(a => a.side === 'against');
  const hasArgs = forArgs.length > 0 || againstArgs.length > 0;
  const verdictScore = summary && !summary.empty ? summary.verdict : null;

  const renderArgCard = (arg, sideClass) => (
    <div className={`np-feed-card ${sideClass}`} key={arg.id}>
      {arg.username && <div className="np-feed-author">{arg.username}</div>}
      <p className="np-feed-content">{arg.content}</p>
      <div className="np-feed-meta">
        {user ? (
          <div className="np-vote-controls">
            <button
              className={`np-vote-btn np-vote-up${voted[`${arg.id}`] === 'up' ? ' active' : ''}`}
              onClick={() => handleVote(arg.id, 'up')}
              title="Thumbs up"
            >
              &#128077;
            </button>
            <span className="np-vote-count">{arg.votes}</span>
            <button
              className={`np-vote-btn np-vote-down${voted[`${arg.id}`] === 'down' ? ' active' : ''}`}
              onClick={() => handleVote(arg.id, 'down')}
              title="Thumbs down"
            >
              &#128078;
            </button>
          </div>
        ) : (
          <span className="np-feed-votes">&#9650; {arg.votes}</span>
        )}
        <span className="np-feed-time">
          {new Date(arg.createdAt).toLocaleString()}
        </span>
      </div>
    </div>
  );

  return (
    <div className="np-main">
      {/* Topic Header */}
      <div className="np-topic-header">
        <Container>
          <button className="np-back-btn" onClick={() => navigate('/')}>
            &larr; Back to topics
          </button>
          <Badge className="np-scope-badge">{scope}</Badge>
          <h1>{topic.title}</h1>
          <p className="np-topic-short-desc">{topic.description}</p>
        </Container>
      </div>

      <Container className="np-content">
        {/* Expandable Topic Details */}
        <div className="np-expandable-card">
          <button
            className="np-expand-toggle"
            onClick={() => setDescExpanded(!descExpanded)}
          >
            <span className="np-expand-label">About this topic</span>
            <span className={`np-expand-chevron${descExpanded ? ' open' : ''}`}>&#9662;</span>
          </button>
          {descExpanded && (
            <div className="np-expand-body">
              <p>{topic.description}</p>
              <div className="np-topic-stats">
                <span>{forArgs.length + againstArgs.length} arguments</span>
                <span className="np-dot">&middot;</span>
                <span className="np-stat-for">{forArgs.length} in favor</span>
                <span className="np-dot">&middot;</span>
                <span className="np-stat-against">{againstArgs.length} against</span>
              </div>
            </div>
          )}
        </div>

        {/* AI Summary & Verdict */}
        {hasArgs && (
          <div className="np-ai-card">
            <div className="np-ai-header">
              <span className="np-ai-icon">&#9733;</span>
              <span className="np-ai-title">AI Debate Analysis</span>
              {summaryLoading && <span className="np-ai-loading">Analyzing...</span>}
            </div>

            {summary && !summary.empty ? (
              <>
                <div className="np-ai-bullets-container">
                  {/* For bullets */}
                  <div className="np-ai-bullets np-ai-for">
                    <div className="np-ai-bullets-label">In Favor</div>
                    {summary.forBullets.length > 0 ? (
                      <ul>
                        {summary.forBullets.map((b, i) => <li key={i}>{b}</li>)}
                      </ul>
                    ) : (
                      <p className="np-ai-no-bullets">No strong arguments yet</p>
                    )}
                  </div>

                  {/* Against bullets */}
                  <div className="np-ai-bullets np-ai-against">
                    <div className="np-ai-bullets-label">Against</div>
                    {summary.againstBullets.length > 0 ? (
                      <ul>
                        {summary.againstBullets.map((b, i) => <li key={i}>{b}</li>)}
                      </ul>
                    ) : (
                      <p className="np-ai-no-bullets">No strong arguments yet</p>
                    )}
                  </div>
                </div>

                {/* Verdict Bar */}
                {verdictScore !== null && (
                  <div className="np-verdict">
                    <div className="np-verdict-labels">
                      <span className="np-verdict-for">In Favor</span>
                      <span className="np-verdict-title">AI Verdict</span>
                      <span className="np-verdict-against">Against</span>
                    </div>
                    <div className="np-verdict-bar">
                      <div
                        className="np-verdict-fill-for"
                        style={{ width: `${100 - verdictScore}%` }}
                      />
                      <div
                        className="np-verdict-fill-against"
                        style={{ width: `${verdictScore}%` }}
                      />
                      <div
                        className="np-verdict-indicator"
                        style={{ left: `${100 - verdictScore}%` }}
                      >
                        <span className="np-verdict-score">
                          {100 - verdictScore}% &ndash; {verdictScore}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              !summaryLoading && (
                <p className="np-ai-placeholder">Post arguments to see the AI analysis.</p>
              )
            )}
          </div>
        )}

        {/* Compose Section -- only for logged-in users */}
        {user ? (
          <div className="np-compose-card">
            <Form onSubmit={handleSubmitArgument}>
              <div className="np-compose-top">
                <div className="np-side-toggle">
                  <button
                    type="button"
                    className={`np-side-btn np-side-for${activeSide === 'for' ? ' active' : ''}`}
                    onClick={() => setActiveSide('for')}
                  >
                    In Favor
                  </button>
                  <button
                    type="button"
                    className={`np-side-btn np-side-against${activeSide === 'against' ? ' active' : ''}`}
                    onClick={() => setActiveSide('against')}
                  >
                    Against
                  </button>
                </div>
              </div>
              <Form.Control
                as="textarea"
                rows={3}
                className="np-compose-input"
                placeholder={activeSide === 'for'
                  ? 'Share an argument in favor...'
                  : 'Share an argument against...'}
                value={newArgument}
                onChange={(e) => setNewArgument(e.target.value)}
                required
              />
              <div className="np-compose-bottom">
                <span className="np-compose-hint">
                  Posting as <strong>{user.username || 'Anonymous'}</strong> &mdash; <strong>{activeSide === 'for' ? 'In Favor' : 'Against'}</strong>
                </span>
                <button type="submit" className="np-btn-primary" disabled={submitting}>
                  {submitting ? 'Posting...' : 'Post Argument'}
                </button>
              </div>
            </Form>
          </div>
        ) : (
          <div className="np-compose-card np-compose-login-prompt">
            <p>
              <Link to="/login">Sign in</Link> or <Link to="/register">create an account</Link> to post an argument.
            </p>
          </div>
        )}

        {/* Debate Feeds */}
        <div className="np-debate-container">
          {/* FOR Column */}
          <div className="np-debate-column">
            <div className="np-debate-column-header np-for-header">
              <span className="np-debate-icon">&#9650;</span>
              In Favor
              <Badge bg="light" text="dark" className="ms-2">{forArgs.length}</Badge>
            </div>
            <div className="np-debate-feed">
              {forArgs.length === 0 ? (
                <div className="np-feed-empty">
                  <p>No arguments in favor yet.</p>
                  <p className="np-feed-empty-sub">Be the first to make a case!</p>
                </div>
              ) : (
                forArgs.map(arg => renderArgCard(arg, 'np-feed-for'))
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="np-debate-divider">
            <div className="np-debate-divider-line"></div>
            <span className="np-debate-vs">VS</span>
            <div className="np-debate-divider-line"></div>
          </div>

          {/* AGAINST Column */}
          <div className="np-debate-column">
            <div className="np-debate-column-header np-against-header">
              <span className="np-debate-icon">&#9660;</span>
              Against
              <Badge bg="light" text="dark" className="ms-2">{againstArgs.length}</Badge>
            </div>
            <div className="np-debate-feed">
              {againstArgs.length === 0 ? (
                <div className="np-feed-empty">
                  <p>No arguments against yet.</p>
                  <p className="np-feed-empty-sub">Present the opposing view!</p>
                </div>
              ) : (
                againstArgs.map(arg => renderArgCard(arg, 'np-feed-against'))
              )}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}

export default TopicPage;
