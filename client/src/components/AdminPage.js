import React, { useState, useEffect, useCallback } from 'react';
import { Container, Form, Badge } from 'react-bootstrap';
import axios from 'axios';

const SCOPES = ['global', 'national', 'local'];
const MODELS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'];
const TASK_LABELS = {
  summarize: 'Debate Summary',
  generateTopics: 'Topic Generation',
  generateArguments: 'Argument Generation'
};

function AdminPage() {
  const [activeTab, setActiveTab] = useState('generate-topics');

  return (
    <div className="np-main">
      <div className="np-admin-header">
        <Container>
          <h1>Admin Console</h1>
          <p>Manage topics, generate content with AI, and configure settings.</p>
        </Container>
      </div>
      <Container className="np-content">
        <div className="np-admin-tabs">
          {[
            { key: 'generate-topics', label: 'Generate Topics' },
            { key: 'generate-args', label: 'Generate Arguments' },
            { key: 'ai-settings', label: 'AI Settings' },
            { key: 'moderation', label: 'Moderation' },
          ].map(tab => (
            <button
              key={tab.key}
              className={`np-admin-tab${activeTab === tab.key ? ' active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="np-admin-panel">
          {activeTab === 'generate-topics' && <GenerateTopicsTab />}
          {activeTab === 'generate-args' && <GenerateArgumentsTab />}
          {activeTab === 'ai-settings' && <AISettingsTab />}
          {activeTab === 'moderation' && <ModerationTab />}
        </div>
      </Container>
    </div>
  );
}

// ━━━ Tab 1: Generate Topics ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function GenerateTopicsTab() {
  const [scope, setScope] = useState('global');
  const [count, setCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await axios.post('/api/admin/generate-topics', { count, scope });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate topics');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="np-admin-section-title">AI Topic Generation</h3>
      <p className="np-admin-section-desc">
        Generate random, popular debate topics using AI. They will be added to the selected scope.
      </p>

      <div className="np-admin-form-row">
        <div className="np-admin-field">
          <Form.Label>Scope</Form.Label>
          <Form.Select value={scope} onChange={e => setScope(e.target.value)}>
            {SCOPES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </Form.Select>
        </div>
        <div className="np-admin-field">
          <Form.Label>Number of topics</Form.Label>
          <Form.Control
            type="number"
            min={1}
            max={10}
            value={count}
            onChange={e => setCount(parseInt(e.target.value) || 1)}
          />
        </div>
        <div className="np-admin-field np-admin-field-btn">
          <button className="np-btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? 'Generating...' : 'Generate Topics'}
          </button>
        </div>
      </div>

      {error && <div className="np-admin-error">{error}</div>}

      {result && (
        <div className="np-admin-result">
          <div className="np-admin-result-header">{result.message}</div>
          {result.topics.map(t => (
            <div className="np-admin-result-item" key={t.id}>
              <strong>{t.title}</strong>
              <p>{t.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ━━━ Tab 2: Generate Arguments ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function GenerateArgumentsTab() {
  const [allTopics, setAllTopics] = useState({});
  const [selectedScope, setSelectedScope] = useState('global');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [count, setCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get('/api/admin/topics').then(res => {
      setAllTopics(res.data);
    }).catch(() => {});
  }, []);

  const topicsForScope = allTopics[selectedScope] || [];

  const handleGenerate = async () => {
    if (!selectedTopicId) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await axios.post('/api/admin/generate-arguments', {
        scope: selectedScope,
        topicId: selectedTopicId,
        count
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate arguments');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="np-admin-section-title">AI Argument Generation</h3>
      <p className="np-admin-section-desc">
        Generate diverse arguments for both sides of a topic. The AI produces arguments in varied
        styles -- academic, casual, emotional, data-driven, and more.
      </p>

      <div className="np-admin-form-row">
        <div className="np-admin-field">
          <Form.Label>Scope</Form.Label>
          <Form.Select value={selectedScope} onChange={e => { setSelectedScope(e.target.value); setSelectedTopicId(''); }}>
            {SCOPES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </Form.Select>
        </div>
        <div className="np-admin-field" style={{ flex: 2 }}>
          <Form.Label>Topic</Form.Label>
          <Form.Select value={selectedTopicId} onChange={e => setSelectedTopicId(e.target.value)}>
            <option value="">-- Select a topic --</option>
            {topicsForScope.map(t => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </Form.Select>
        </div>
      </div>
      <div className="np-admin-form-row">
        <div className="np-admin-field">
          <Form.Label>Arguments per side</Form.Label>
          <Form.Control
            type="number"
            min={1}
            max={10}
            value={count}
            onChange={e => setCount(parseInt(e.target.value) || 1)}
          />
        </div>
        <div className="np-admin-field np-admin-field-btn">
          <button className="np-btn-primary" onClick={handleGenerate} disabled={loading || !selectedTopicId}>
            {loading ? 'Generating...' : 'Generate Arguments'}
          </button>
        </div>
      </div>

      {error && <div className="np-admin-error">{error}</div>}

      {result && (
        <div className="np-admin-result">
          <div className="np-admin-result-header">{result.message}</div>
          <div className="np-admin-args-grid">
            <div>
              <h4 className="np-admin-args-label np-for-text">In Favor</h4>
              {result.arguments.for.map(a => (
                <div className="np-admin-result-item np-admin-arg-for" key={a.id}>
                  {a.content}
                </div>
              ))}
            </div>
            <div>
              <h4 className="np-admin-args-label np-against-text">Against</h4>
              {result.arguments.against.map(a => (
                <div className="np-admin-result-item np-admin-arg-against" key={a.id}>
                  {a.content}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ━━━ Tab 3: AI Settings ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function AISettingsTab() {
  const [configs, setConfigs] = useState(null);
  const [saving, setSaving] = useState({});
  const [messages, setMessages] = useState({});

  useEffect(() => {
    axios.get('/api/admin/ai-config').then(res => {
      setConfigs(res.data);
    }).catch(() => {});
  }, []);

  const handleChange = (task, field, value) => {
    setConfigs(prev => ({
      ...prev,
      [task]: { ...prev[task], [field]: value }
    }));
  };

  const handleSave = async (task) => {
    setSaving(prev => ({ ...prev, [task]: true }));
    try {
      const res = await axios.put(`/api/admin/ai-config/${task}`, configs[task]);
      setConfigs(prev => ({ ...prev, [task]: res.data }));
      setMessages(prev => ({ ...prev, [task]: 'Saved successfully' }));
      setTimeout(() => setMessages(prev => ({ ...prev, [task]: '' })), 3000);
    } catch (err) {
      setMessages(prev => ({ ...prev, [task]: 'Error saving' }));
    } finally {
      setSaving(prev => ({ ...prev, [task]: false }));
    }
  };

  const handleReset = async (task) => {
    try {
      const res = await axios.post(`/api/admin/ai-config/${task}/reset`);
      setConfigs(prev => ({ ...prev, [task]: res.data }));
      setMessages(prev => ({ ...prev, [task]: 'Reset to defaults' }));
      setTimeout(() => setMessages(prev => ({ ...prev, [task]: '' })), 3000);
    } catch (err) {
      setMessages(prev => ({ ...prev, [task]: 'Error resetting' }));
    }
  };

  if (!configs) return <p>Loading configuration...</p>;

  return (
    <div>
      <h3 className="np-admin-section-title">AI Model &amp; Prompt Settings</h3>
      <p className="np-admin-section-desc">
        Configure which AI model, prompt, and temperature to use for each task.
      </p>

      {Object.keys(TASK_LABELS).map(task => (
        <div className="np-admin-config-card" key={task}>
          <div className="np-admin-config-header">
            <h4>{TASK_LABELS[task]}</h4>
            {messages[task] && <span className="np-admin-config-msg">{messages[task]}</span>}
          </div>

          <div className="np-admin-form-row">
            <div className="np-admin-field">
              <Form.Label>Model</Form.Label>
              <Form.Select
                value={configs[task]?.model || 'gpt-4o-mini'}
                onChange={e => handleChange(task, 'model', e.target.value)}
              >
                {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
              </Form.Select>
            </div>
            <div className="np-admin-field">
              <Form.Label>Temperature: {configs[task]?.temperature?.toFixed(1)}</Form.Label>
              <Form.Range
                min={0}
                max={1}
                step={0.1}
                value={configs[task]?.temperature ?? 0.5}
                onChange={e => handleChange(task, 'temperature', parseFloat(e.target.value))}
              />
            </div>
          </div>

          <div className="np-admin-field" style={{ marginBottom: '1rem' }}>
            <Form.Label>Prompt template</Form.Label>
            <Form.Control
              as="textarea"
              rows={8}
              className="np-admin-prompt-textarea"
              value={configs[task]?.prompt || ''}
              onChange={e => handleChange(task, 'prompt', e.target.value)}
            />
            <small className="text-muted">
              Use {'{{variable}}'} placeholders. They are replaced at runtime.
            </small>
          </div>

          <div className="np-admin-config-actions">
            <button
              className="np-btn-primary"
              onClick={() => handleSave(task)}
              disabled={saving[task]}
            >
              {saving[task] ? 'Saving...' : 'Save'}
            </button>
            <button className="np-btn-outline" onClick={() => handleReset(task)}>
              Reset to Default
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ━━━ Tab 4: Moderation ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function ModerationTab() {
  const [allTopics, setAllTopics] = useState({});
  const [expandedTopic, setExpandedTopic] = useState(null);
  const [topicArgs, setTopicArgs] = useState([]);
  const [argsLoading, setArgsLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [summarizing, setSummarizing] = useState(null);

  const fetchTopics = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/topics');
      setAllTopics(res.data);
    } catch (err) {}
  }, []);

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  const showMessage = (msg) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(''), 3000);
  };

  const handleDeleteTopic = async (scope, id) => {
    if (!window.confirm('Delete this topic and all its arguments?')) return;
    try {
      await axios.delete(`/api/admin/topics/${scope}/${id}`);
      showMessage('Topic deleted');
      fetchTopics();
      if (expandedTopic === `${scope}-${id}`) {
        setExpandedTopic(null);
        setTopicArgs([]);
      }
    } catch (err) {
      showMessage('Error deleting topic');
    }
  };

  const handleReSummarize = async (scope, id) => {
    setSummarizing(`${scope}-${id}`);
    try {
      await axios.post(`/api/admin/topics/${scope}/${id}/re-summarize`);
      showMessage('Summary regenerated');
    } catch (err) {
      showMessage('Error regenerating summary');
    } finally {
      setSummarizing(null);
    }
  };

  const handleExpandTopic = async (scope, id) => {
    const key = `${scope}-${id}`;
    if (expandedTopic === key) {
      setExpandedTopic(null);
      setTopicArgs([]);
      return;
    }
    setExpandedTopic(key);
    setArgsLoading(true);
    try {
      const res = await axios.get(`/api/admin/topics/${scope}/${id}/arguments`);
      setTopicArgs(res.data);
    } catch (err) {
      setTopicArgs([]);
    } finally {
      setArgsLoading(false);
    }
  };

  const handleDeleteArg = async (scope, topicId, argId) => {
    try {
      await axios.delete(`/api/admin/topics/${scope}/${topicId}/arguments/${argId}`);
      setTopicArgs(prev => prev.filter(a => a.id !== argId));
      showMessage('Argument deleted');
      fetchTopics();
    } catch (err) {
      showMessage('Error deleting argument');
    }
  };

  return (
    <div>
      <h3 className="np-admin-section-title">Moderation</h3>
      <p className="np-admin-section-desc">
        Manage topics and arguments. Delete content or force re-run the AI summary.
      </p>

      {actionMsg && <div className="np-admin-toast">{actionMsg}</div>}

      {SCOPES.map(scope => (
        <div className="np-admin-mod-scope" key={scope}>
          <h4 className="np-admin-mod-scope-title">
            {scope.charAt(0).toUpperCase() + scope.slice(1)}
            <Badge bg="secondary" className="ms-2">{(allTopics[scope] || []).length}</Badge>
          </h4>

          {(allTopics[scope] || []).length === 0 ? (
            <p className="np-admin-mod-empty">No topics in this scope.</p>
          ) : (
            (allTopics[scope] || []).map(topic => {
              const key = `${scope}-${topic.id}`;
              const isExpanded = expandedTopic === key;

              return (
                <div className="np-admin-mod-topic" key={topic.id}>
                  <div className="np-admin-mod-topic-row">
                    <button
                      className="np-admin-mod-expand"
                      onClick={() => handleExpandTopic(scope, topic.id)}
                    >
                      <span className={`np-expand-chevron${isExpanded ? ' open' : ''}`}>&#9662;</span>
                    </button>
                    <div className="np-admin-mod-topic-info">
                      <strong>{topic.title}</strong>
                      <div className="np-admin-mod-topic-stats">
                        <span>{topic.argumentCount} args</span>
                        <span className="np-stat-for">{topic.forCount} for</span>
                        <span className="np-stat-against">{topic.againstCount} against</span>
                      </div>
                    </div>
                    <div className="np-admin-mod-actions">
                      <button
                        className="np-admin-mod-btn np-admin-mod-btn-resum"
                        onClick={() => handleReSummarize(scope, topic.id)}
                        disabled={summarizing === key}
                        title="Re-run AI summary"
                      >
                        {summarizing === key ? '...' : 'Re-summarize'}
                      </button>
                      <button
                        className="np-admin-mod-btn np-admin-mod-btn-del"
                        onClick={() => handleDeleteTopic(scope, topic.id)}
                        title="Delete topic"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="np-admin-mod-args">
                      {argsLoading ? (
                        <p className="np-admin-mod-args-loading">Loading arguments...</p>
                      ) : topicArgs.length === 0 ? (
                        <p className="np-admin-mod-empty">No arguments for this topic.</p>
                      ) : (
                        topicArgs.map(arg => (
                          <div className={`np-admin-mod-arg${arg.side === 'for' ? ' np-mod-arg-for' : ' np-mod-arg-against'}`} key={arg.id}>
                            <div className="np-admin-mod-arg-content">
                              <Badge bg={arg.side === 'for' ? 'success' : 'danger'} className="me-2">
                                {arg.side}
                              </Badge>
                              {arg.content}
                            </div>
                            <button
                              className="np-admin-mod-btn np-admin-mod-btn-del-sm"
                              onClick={() => handleDeleteArg(scope, topic.id, arg.id)}
                            >
                              &times;
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ))}
    </div>
  );
}

export default AdminPage;
