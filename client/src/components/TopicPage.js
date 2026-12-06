import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Container, Badge, Form } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import DebateGaugeCanvas from './DebateGaugeCanvas';
import {
  IconArrowLeft,
  IconShare,
  IconSparkles,
  IconThumbUp,
  IconThumbDown,
  IconMic,
  IconVolume,
  IconRefresh,
  IconChevronDown,
  IconTerminal,
  IconCheck
} from './Icons';

const MAX_ARG_LENGTH = 800;

function formatRelativeTime(isoDate) {
  if (!isoDate) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(isoDate).toLocaleDateString();
}

function TopicPage() {
  const { scope, id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newArgument, setNewArgument] = useState('');
  const [activeSide, setActiveSide] = useState('for');
  const [submitting, setSubmitting] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // AI Summary state
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Toast notification (aria-live)
  const [toast, setToast] = useState('');

  // HTML5 Web Speech API states
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef(null);

  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
  const supportsSpeechSynthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const draftKey = `np_draft_${scope}_${id}`;
  const votesKey = `np_votes_${scope}_${id}`;

  // Track which arguments the user has voted on (persisted in HTML5 localStorage)
  const [voted, setVoted] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(votesKey) || '{}');
    } catch {
      return {};
    }
  });

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }, []);

  // Restore saved draft from localStorage on topic switch
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed.content) {
          setNewArgument(parsed.content);
          setActiveSide(parsed.side === 'against' ? 'against' : 'for');
          setDraftRestored(true);
        }
      } else {
        setNewArgument('');
        setDraftRestored(false);
      }
      const savedVotes = JSON.parse(localStorage.getItem(votesKey) || '{}');
      setVoted(savedVotes);
    } catch {
      // ignore storage errors
    }
  }, [draftKey, votesKey]);

  // Auto-save draft to HTML5 localStorage
  useEffect(() => {
    try {
      if (newArgument.trim()) {
        localStorage.setItem(draftKey, JSON.stringify({ content: newArgument, side: activeSide }));
      } else {
        localStorage.removeItem(draftKey);
      }
    } catch {
      // ignore storage errors
    }
  }, [newArgument, activeSide, draftKey]);

  // Stop speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (supportsSpeechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [supportsSpeechSynthesis]);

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
        content: newArgument.trim(),
        side: activeSide,
        username: user?.username || 'Anonymous'
      });
      const updatedTopic = {
        ...topic,
        arguments: [...(topic.arguments || []), response.data]
      };
      setTopic(updatedTopic);
      setNewArgument('');
      setDraftRestored(false);
      try {
        localStorage.removeItem(draftKey);
      } catch {}
      showToast('Argument posted!');

      // Re-fetch AI summary after posting
      setTimeout(() => fetchSummary(), 300);
    } catch (error) {
      console.error('Error adding argument:', error);
      showToast('Failed to post argument');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (argId, direction) => {
    const voteKey = `${argId}`;
    const currentVote = voted[voteKey];
    const newDirection = currentVote === direction ? 'undo' : direction;

    try {
      const response = await axios.post(`/api/topics/${scope}/${id}/arguments/${argId}/vote`, {
        direction: newDirection,
        previousVote: currentVote || null
      });

      const updatedArgs = topic.arguments.map((a) =>
        a.id === argId ? { ...a, votes: response.data.votes } : a
      );
      setTopic({ ...topic, arguments: updatedArgs });

      let nextVoted;
      if (newDirection === 'undo') {
        nextVoted = { ...voted };
        delete nextVoted[voteKey];
      } else {
        nextVoted = { ...voted, [voteKey]: direction };
      }
      setVoted(nextVoted);
      try {
        localStorage.setItem(votesKey, JSON.stringify(nextVoted));
      } catch {}
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  // HTML5 Web Share API with Clipboard fallback
  const handleShareTopic = async () => {
    const shareData = {
      title: `NuancedPolitics: ${topic.title}`,
      text: topic.description,
      url: window.location.href
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Debate link copied to clipboard');
      }
    } catch {
      // user cancelled share dialog
    }
  };

  // HTML5 Web Speech API — Voice Dictation
  const handleToggleDictation = () => {
    if (!SpeechRecognitionAPI) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ')
        .trim();
      if (transcript) {
        setNewArgument((prev) => (prev ? `${prev} ${transcript}` : transcript).slice(0, MAX_ARG_LENGTH));
      }
    };

    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  // HTML5 SpeechSynthesis API — Read AI Summary aloud
  const handleSpeakSummary = () => {
    if (!supportsSpeechSynthesis || !summary) return;

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const forPct = 100 - summary.verdict;
    const text = [
      `Debate analysis for ${topic.title}.`,
      summary.forBullets?.length
        ? `Arguments in favor: ${summary.forBullets.join('. ')}.`
        : '',
      summary.againstBullets?.length
        ? `Arguments against: ${summary.againstBullets.join('. ')}.`
        : '',
      `Overall verdict: ${forPct} percent in favor, ${summary.verdict} percent against.`
    ]
      .filter(Boolean)
      .join(' ');

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  if (loading) {
    return (
      <Container className="np-content">
        <div className="np-card">
          <div className="np-skeleton" style={{ height: 28, width: '45%', marginBottom: 14 }} />
          <div className="np-skeleton" style={{ height: 16, width: '75%', marginBottom: 24 }} />
          <div className="np-skeleton" style={{ height: 160, width: '100%' }} />
        </div>
      </Container>
    );
  }

  if (!topic) {
    return (
      <Container className="np-content">
        <div className="np-empty">
          <p>Topic not found.</p>
          <button type="button" className="np-btn-outline" onClick={() => navigate('/')}>
            Back to Debates
          </button>
        </div>
      </Container>
    );
  }

  const forArgs = (topic.arguments || []).filter((a) => a.side === 'for');
  const againstArgs = (topic.arguments || []).filter((a) => a.side === 'against');
  const hasArgs = forArgs.length > 0 || againstArgs.length > 0;
  const verdictScore = summary && !summary.empty ? summary.verdict : null;
  const forPercent = verdictScore !== null ? 100 - verdictScore : 50;

  const renderArgCard = (arg, sideClass) => {
    const isAi = (arg.username || '').startsWith('AI');
    return (
      <article className={`np-feed-card ${sideClass}`} key={arg.id}>
        <div className="np-feed-card-head">
          <div className="np-feed-author">
            <span>{arg.username || 'Anonymous'}</span>
            {isAi && <span className="np-ai-author-tag">AI</span>}
          </div>
          <time
            className="np-feed-time"
            dateTime={arg.createdAt}
            title={new Date(arg.createdAt).toLocaleString()}
          >
            {formatRelativeTime(arg.createdAt)}
          </time>
        </div>
        <p className="np-feed-content">{arg.content}</p>
        <div className="np-feed-meta">
          {user ? (
            <div className="np-vote-controls" role="group" aria-label="Vote on argument">
              <button
                type="button"
                className={`np-vote-btn np-vote-up${voted[`${arg.id}`] === 'up' ? ' active' : ''}`}
                onClick={() => handleVote(arg.id, 'up')}
                aria-pressed={voted[`${arg.id}`] === 'up'}
                aria-label="Upvote argument"
                title="Thumbs up"
              >
                <IconThumbUp size={14} />
              </button>
              <span className="np-vote-count">{arg.votes}</span>
              <button
                type="button"
                className={`np-vote-btn np-vote-down${voted[`${arg.id}`] === 'down' ? ' active' : ''}`}
                onClick={() => handleVote(arg.id, 'down')}
                aria-pressed={voted[`${arg.id}`] === 'down'}
                aria-label="Downvote argument"
                title="Thumbs down"
              >
                <IconThumbDown size={14} />
              </button>
            </div>
          ) : (
            <span className="np-feed-votes">Score: {arg.votes}</span>
          )}
        </div>
      </article>
    );
  };

  return (
    <div>
      {/* Topic Header */}
      <section className="np-topic-header" aria-labelledby="topic-title">
        <Container>
          <div className="np-topic-header-bar">
            <button type="button" className="np-back-btn" onClick={() => navigate('/')}>
              <IconArrowLeft size={15} /> Back to debates
            </button>
            <button type="button" className="np-back-btn" onClick={handleShareTopic}>
              <IconShare size={15} /> Share
            </button>
          </div>
          <Badge className="np-scope-badge">{scope}</Badge>
          <h1 id="topic-title">{topic.title}</h1>
          <p className="np-topic-short-desc">{topic.description}</p>
        </Container>
      </section>

      <Container className="np-content">
        {/* Native HTML5 <details> / <summary> Topic Context */}
        <details className="np-details-card">
          <summary>
            <span>About this debate &amp; participation stats</span>
            <span className="np-details-chevron">
              <IconChevronDown size={16} />
            </span>
          </summary>
          <div className="np-details-body">
            <p>{topic.description}</p>
            <div className="np-topic-stats">
              <span>{forArgs.length + againstArgs.length} total arguments</span>
              <span className="np-dot">&middot;</span>
              <span className="np-stat-for">{forArgs.length} in favor</span>
              <span className="np-dot">&middot;</span>
              <span className="np-stat-against">{againstArgs.length} against</span>
            </div>
          </div>
        </details>

        {/* AI Summary & HTML5 <canvas> Verdict Gauge */}
        {hasArgs && (
          <section className="np-ai-card" aria-labelledby="ai-analysis-title">
            <div className="np-ai-header">
              <div className="np-ai-header-left">
                <span className="np-ai-icon">
                  <IconSparkles size={18} />
                </span>
                <div>
                  <div className="np-ai-title" id="ai-analysis-title">
                    AI Debate Analysis
                  </div>
                </div>
                {summary?.provider && (
                  <span className="np-provider-chip" title="Generated via headless server CLI">
                    <IconTerminal size={12} />
                    {summary.provider} CLI
                    {summary.durationMs ? ` · ${(summary.durationMs / 1000).toFixed(1)}s` : ''}
                  </span>
                )}
              </div>

              <div className="np-ai-actions">
                {supportsSpeechSynthesis && summary && !summary.empty && (
                  <button
                    type="button"
                    className={`np-btn-ghost${speaking ? ' active' : ''}`}
                    onClick={handleSpeakSummary}
                  >
                    <IconVolume size={14} />
                    {speaking ? 'Stop' : 'Listen'}
                  </button>
                )}
                <button
                  type="button"
                  className="np-btn-ghost"
                  onClick={fetchSummary}
                  disabled={summaryLoading}
                >
                  <IconRefresh size={14} />
                  {summaryLoading ? 'Analyzing...' : 'Refresh'}
                </button>
              </div>
            </div>

            {summaryLoading && (
              <progress className="np-progress" aria-label="Analyzing debate with headless AI CLI" />
            )}

            {summary && !summary.empty ? (
              <div className="np-ai-grid">
                <DebateGaugeCanvas verdict={verdictScore ?? 50} />

                <div>
                  <div className="np-ai-bullets-container">
                    <div className="np-ai-bullets np-ai-for">
                      <div className="np-ai-bullets-label">Strongest In Favor</div>
                      {summary.forBullets.length > 0 ? (
                        <ul>
                          {summary.forBullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="np-ai-no-bullets">No strong arguments yet</p>
                      )}
                    </div>

                    <div className="np-ai-bullets np-ai-against">
                      <div className="np-ai-bullets-label">Strongest Against</div>
                      {summary.againstBullets.length > 0 ? (
                        <ul>
                          {summary.againstBullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="np-ai-no-bullets">No strong arguments yet</p>
                      )}
                    </div>
                  </div>

                  {verdictScore !== null && (
                    <div>
                      <div className="np-verdict-labels">
                        <span className="np-verdict-for">In Favor {forPercent}%</span>
                        <span className="np-verdict-title">Verdict Meter</span>
                        <span className="np-verdict-against">Against {verdictScore}%</span>
                      </div>
                      <meter
                        className="sr-only-meter"
                        min={0}
                        max={100}
                        low={35}
                        high={65}
                        optimum={50}
                        value={forPercent}
                      >
                        {forPercent}% in favor
                      </meter>
                      <div className="np-verdict-bar" aria-hidden="true">
                        <div className="np-verdict-fill-for" style={{ width: `${forPercent}%` }} />
                        <div className="np-verdict-fill-against" style={{ width: `${verdictScore}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              !summaryLoading && (
                <p className="np-ai-placeholder">
                  Post arguments or click Refresh to synthesize the debate via headless CLI.
                </p>
              )
            )}
          </section>
        )}

        {/* Compose Section -- with HTML5 Drafts, Dictation & <output> counter */}
        {user ? (
          <section className="np-compose-card" aria-label="Post an argument">
            <Form onSubmit={handleSubmitArgument}>
              <div className="np-compose-top">
                <div className="np-side-toggle" role="radiogroup" aria-label="Choose debate stance">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={activeSide === 'for'}
                    className={`np-side-btn np-side-for${activeSide === 'for' ? ' active' : ''}`}
                    onClick={() => setActiveSide('for')}
                  >
                    In Favor
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={activeSide === 'against'}
                    className={`np-side-btn np-side-against${activeSide === 'against' ? ' active' : ''}`}
                    onClick={() => setActiveSide('against')}
                  >
                    Against
                  </button>
                </div>

                <div className="np-compose-tools">
                  {draftRestored && (
                    <span className="np-draft-badge">
                      Draft auto-saved
                    </span>
                  )}
                  {SpeechRecognitionAPI && (
                    <button
                      type="button"
                      className={`np-btn-ghost np-mic-btn${listening ? ' recording' : ''}`}
                      onClick={handleToggleDictation}
                      title="Dictate argument using HTML5 Web Speech API"
                    >
                      <IconMic size={14} />
                      {listening ? 'Listening...' : 'Dictate'}
                    </button>
                  )}
                </div>
              </div>

              <Form.Control
                id="argument-textarea"
                as="textarea"
                rows={3}
                maxLength={MAX_ARG_LENGTH}
                className="np-compose-input"
                placeholder={
                  activeSide === 'for'
                    ? 'Make a well-reasoned case in favor...'
                    : 'Present a well-reasoned counterargument...'
                }
                value={newArgument}
                onChange={(e) => setNewArgument(e.target.value)}
                required
              />

              <progress
                className="np-progress mt-2 mb-0"
                value={newArgument.length}
                max={MAX_ARG_LENGTH}
                aria-hidden="true"
              />

              <div className="np-compose-bottom">
                <div className="np-compose-meta">
                  <span>
                    Posting publicly as <strong>{user.username || 'Anonymous'}</strong> &mdash;{' '}
                    <strong>{activeSide === 'for' ? 'In Favor' : 'Against'}</strong>
                  </span>
                  <output
                    htmlFor="argument-textarea"
                    className={`np-char-output${newArgument.length > MAX_ARG_LENGTH * 0.9 ? ' warn' : ''}`}
                  >
                    {newArgument.length}/{MAX_ARG_LENGTH}
                  </output>
                </div>
                <button type="submit" className="np-btn-primary" disabled={submitting}>
                  {submitting ? 'Posting...' : 'Post Argument'}
                </button>
              </div>
              <p className="np-compose-privacy-note">
                Your username and stated opinion will be publicly visible and included in AI debate
                summaries. Your email is never shown.{' '}
                <Link to="/privacy">Visibility &amp; data deletion</Link>
              </p>
            </Form>
          </section>
        ) : (
          <div className="np-compose-card np-compose-login-prompt">
            <p>
              <Link to="/login">Sign in</Link> or <Link to="/register">create an account</Link> to
              post an argument and vote on reasoning.
            </p>
          </div>
        )}

        {/* Split Debate Feeds */}
        <div className="np-debate-container">
          <section className="np-debate-column" aria-labelledby="for-heading">
            <div className="np-debate-column-header np-for-header" id="for-heading">
              <span>In Favor</span>
              <span className="np-col-count">{forArgs.length}</span>
            </div>
            <div className="np-debate-feed">
              {forArgs.length === 0 ? (
                <div className="np-feed-empty">
                  <p>No arguments in favor yet.</p>
                  <p className="np-feed-empty-sub">Be the first to make a case!</p>
                </div>
              ) : (
                forArgs.map((arg) => renderArgCard(arg, 'np-feed-for'))
              )}
            </div>
          </section>

          <div className="np-debate-divider" aria-hidden="true">
            <div className="np-debate-divider-line" />
            <span className="np-debate-vs">VS</span>
            <div className="np-debate-divider-line" />
          </div>

          <section className="np-debate-column" aria-labelledby="against-heading">
            <div className="np-debate-column-header np-against-header" id="against-heading">
              <span>Against</span>
              <span className="np-col-count">{againstArgs.length}</span>
            </div>
            <div className="np-debate-feed">
              {againstArgs.length === 0 ? (
                <div className="np-feed-empty">
                  <p>No arguments against yet.</p>
                  <p className="np-feed-empty-sub">Present the opposing view!</p>
                </div>
              ) : (
                againstArgs.map((arg) => renderArgCard(arg, 'np-feed-against'))
              )}
            </div>
          </section>
        </div>
      </Container>

      {toast && (
        <div className="np-toast" role="status" aria-live="polite">
          <IconCheck size={15} />
          {toast}
        </div>
      )}
    </div>
  );
}

export default TopicPage;
