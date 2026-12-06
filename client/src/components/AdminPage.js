import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Container, Form, Badge } from 'react-bootstrap';
import axios from 'axios';
import {
  IconTerminal,
  IconSparkles,
  IconChevronDown,
  IconRefresh,
  IconTrash,
  IconCheck
} from './Icons';

const SCOPES = ['global', 'national', 'local'];
const TASK_LABELS = {
  summarize: 'Debate Summary',
  generateTopics: 'Topic Generation',
  generateArguments: 'Argument Generation'
};

function AdminPage() {
  const [activeTab, setActiveTab] = useState('generate-topics');
  const [cliStatus, setCliStatus] = useState(null);
  const [testingProvider, setTestingProvider] = useState(null);
  const [testResults, setTestResults] = useState({});

  const fetchProviders = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/ai-providers');
      setCliStatus(res.data);
    } catch (err) {
      console.error('Failed to load CLI provider status:', err);
    }
  }, []);

  useEffect(() => {
    fetchProviders();
  }, [fetchProviders]);

  const handleTestCli = async (provider) => {
    setTestingProvider(provider);
    setTestResults((prev) => ({ ...prev, [provider]: null }));
    try {
      const res = await axios.post('/api/admin/ai-providers/test', { provider, effort: 'low' });
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          ok: true,
          text: `Connected (${(res.data.durationMs / 1000).toFixed(1)}s)`
        }
      }));
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          ok: false,
          text: err.response?.data?.message || 'Connection test failed'
        }
      }));
    } finally {
      setTestingProvider(null);
    }
  };

  return (
    <div>
      <section className="np-admin-header" aria-labelledby="admin-title">
        <Container>
          <h1 id="admin-title">Admin Console</h1>
          <p>
            Generate balanced debates, configure headless <code>agy</code> &amp; <code>claude</code> CLIs, and moderate content.
          </p>
        </Container>
      </section>

      <Container className="np-content">
        {/* Live Headless CLI Provider Status Banner */}
        {cliStatus && (
          <section className="np-cli-banner" aria-label="Headless AI CLI status">
            {['agy', 'claude'].map((key) => {
              const info = cliStatus.providers?.[key];
              const testRes = testResults[key];
              return (
                <div className="np-cli-card" key={key}>
                  <div className="np-cli-card-top">
                    <span className="np-cli-name">
                      <IconTerminal size={16} />
                      {info?.name || key}
                    </span>
                    <span className={`np-status-pill ${info?.available ? 'ok' : 'missing'}`}>
                      {info?.available ? 'Available' : 'Not Found'}
                    </span>
                  </div>
                  <div className="np-cli-path">
                    {info?.path || `Install \`${key}\` CLI and ensure it is in PATH`}
                  </div>
                  <div className="d-flex align-items-center justify-content-between gap-2 mt-1">
                    <button
                      type="button"
                      className="np-btn-ghost"
                      disabled={!info?.available || testingProvider !== null}
                      onClick={() => handleTestCli(key)}
                    >
                      {testingProvider === key ? 'Testing...' : `Test ${key} headless`}
                    </button>
                    {testRes && (
                      <span
                        className="small fw-semibold"
                        style={{ color: testRes.ok ? 'var(--np-for)' : 'var(--np-against)' }}
                      >
                        {testRes.text}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <div className="np-admin-tabs" role="tablist" aria-label="Admin sections">
          {[
            { key: 'generate-topics', label: 'Generate Topics' },
            { key: 'generate-args', label: 'Generate Arguments' },
            { key: 'ai-settings', label: 'Headless CLI Settings' },
            { key: 'moderation', label: 'Moderation' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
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
          {activeTab === 'ai-settings' && <AISettingsTab cliStatus={cliStatus} />}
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
    <section>
      <h2 className="np-admin-section-title">AI Topic Generation</h2>
      <p className="np-admin-section-desc">
        Generate timely, balanced debate topics using the configured headless CLI provider.
      </p>

      <div className="np-admin-form-row">
        <div className="np-admin-field">
          <Form.Label>Scope</Form.Label>
          <Form.Select value={scope} onChange={(e) => setScope(e.target.value)}>
            {SCOPES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="np-admin-field">
          <Form.Label>Number of topics</Form.Label>
          <Form.Control
            type="number"
            min={1}
            max={10}
            value={count}
            onChange={(e) => setCount(parseInt(e.target.value, 10) || 1)}
          />
        </div>
        <div className="np-admin-field np-admin-field-btn">
          <button type="button" className="np-btn-primary" onClick={handleGenerate} disabled={loading}>
            <IconSparkles size={15} />
            {loading ? 'Running CLI...' : 'Generate Topics'}
          </button>
        </div>
      </div>

      {loading && <progress className="np-progress" aria-label="Generating topics via headless CLI" />}
      {error && <div className="np-admin-error">{error}</div>}

      {result && (
        <div className="np-admin-result">
          <div className="np-admin-result-header">
            <span>{result.message}</span>
            {result.durationMs && <span>{(result.durationMs / 1000).toFixed(1)}s</span>}
          </div>
          {result.topics.map((t) => (
            <div className="np-admin-result-item" key={t.id}>
              <strong>{t.title}</strong>
              <p>{t.description}</p>
            </div>
          ))}
        </div>
      )}
    </section>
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
    axios
      .get('/api/admin/topics')
      .then((res) => setAllTopics(res.data))
      .catch(() => {});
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
    <section>
      <h2 className="np-admin-section-title">AI Argument Generation</h2>
      <p className="np-admin-section-desc">
        Seed diverse perspectives for both sides of a topic in parallel via headless CLI.
      </p>

      <div className="np-admin-form-row">
        <div className="np-admin-field">
          <Form.Label>Scope</Form.Label>
          <Form.Select
            value={selectedScope}
            onChange={(e) => {
              setSelectedScope(e.target.value);
              setSelectedTopicId('');
            }}
          >
            {SCOPES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="np-admin-field" style={{ flex: 2 }}>
          <Form.Label>Topic</Form.Label>
          <Form.Select value={selectedTopicId} onChange={(e) => setSelectedTopicId(e.target.value)}>
            <option value="">-- Select a topic --</option>
            {topicsForScope.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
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
            onChange={(e) => setCount(parseInt(e.target.value, 10) || 1)}
          />
        </div>
        <div className="np-admin-field np-admin-field-btn">
          <button
            type="button"
            className="np-btn-primary"
            onClick={handleGenerate}
            disabled={loading || !selectedTopicId}
          >
            <IconSparkles size={15} />
            {loading ? 'Running CLI...' : 'Generate Arguments'}
          </button>
        </div>
      </div>

      {loading && <progress className="np-progress" aria-label="Generating arguments via headless CLI" />}
      {error && <div className="np-admin-error">{error}</div>}

      {result && (
        <div className="np-admin-result">
          <div className="np-admin-result-header">
            <span>{result.message}</span>
          </div>
          <div className="np-admin-args-grid">
            <div>
              <h4 className="np-admin-args-label np-for-text">In Favor</h4>
              {result.arguments.for.map((a) => (
                <div className="np-admin-result-item np-admin-arg-for" key={a.id}>
                  {a.content}
                </div>
              ))}
            </div>
            <div>
              <h4 className="np-admin-args-label np-against-text">Against</h4>
              {result.arguments.against.map((a) => (
                <div className="np-admin-result-item np-admin-arg-against" key={a.id}>
                  {a.content}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ━━━ Tab 3: Headless CLI Settings ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function AISettingsTab({ cliStatus }) {
  const [configs, setConfigs] = useState(null);
  const [saving, setSaving] = useState({});
  const [messages, setMessages] = useState({});

  useEffect(() => {
    axios
      .get('/api/admin/ai-config')
      .then((res) => setConfigs(res.data))
      .catch(() => {});
  }, []);

  const handleChange = (task, field, value) => {
    setConfigs((prev) => ({
      ...prev,
      [task]: { ...prev[task], [field]: value }
    }));
  };

  const handleSave = async (task) => {
    setSaving((prev) => ({ ...prev, [task]: true }));
    try {
      const res = await axios.put(`/api/admin/ai-config/${task}`, configs[task]);
      setConfigs((prev) => ({ ...prev, [task]: res.data }));
      setMessages((prev) => ({ ...prev, [task]: 'Saved successfully' }));
      setTimeout(() => setMessages((prev) => ({ ...prev, [task]: '' })), 3000);
    } catch (err) {
      setMessages((prev) => ({ ...prev, [task]: 'Error saving' }));
    } finally {
      setSaving((prev) => ({ ...prev, [task]: false }));
    }
  };

  const handleReset = async (task) => {
    try {
      const res = await axios.post(`/api/admin/ai-config/${task}/reset`);
      setConfigs((prev) => ({ ...prev, [task]: res.data }));
      setMessages((prev) => ({ ...prev, [task]: 'Reset to defaults' }));
      setTimeout(() => setMessages((prev) => ({ ...prev, [task]: '' })), 3000);
    } catch (err) {
      setMessages((prev) => ({ ...prev, [task]: 'Error resetting' }));
    }
  };

  if (!configs) return <p>Loading CLI configuration...</p>;

  const efforts = cliStatus?.efforts || ['low', 'medium', 'high'];

  return (
    <section>
      <h2 className="np-admin-section-title">Headless CLI Provider &amp; Prompt Settings</h2>
      <p className="np-admin-section-desc">
        Choose between <code>agy</code> (Antigravity CLI), <code>claude</code> (Claude Code CLI), or
        automatic fallback for each AI task. Leave Model empty to use the CLI&apos;s configured default.
      </p>

      {Object.keys(TASK_LABELS).map((task) => {
        const taskCfg = configs[task] || {};
        const provider = taskCfg.provider || 'auto';
        const suggestedModels =
          provider === 'agy'
            ? cliStatus?.providers?.agy?.suggestedModels || []
            : provider === 'claude'
            ? cliStatus?.providers?.claude?.suggestedModels || []
            : [
                ...(cliStatus?.providers?.agy?.suggestedModels || []),
                ...(cliStatus?.providers?.claude?.suggestedModels || [])
              ].filter(Boolean);

        return (
          <div className="np-admin-config-card" key={task}>
            <div className="np-admin-config-header">
              <h4>{TASK_LABELS[task]}</h4>
              {messages[task] && <span className="np-admin-config-msg">{messages[task]}</span>}
            </div>

            <div className="np-admin-form-row">
              <div className="np-admin-field">
                <Form.Label>CLI Provider</Form.Label>
                <Form.Select
                  value={provider}
                  onChange={(e) => handleChange(task, 'provider', e.target.value)}
                >
                  <option value="auto">Auto (agy &rarr; claude fallback)</option>
                  <option value="agy">Antigravity CLI (agy -p)</option>
                  <option value="claude">Claude Code CLI (claude -p)</option>
                </Form.Select>
              </div>

              <div className="np-admin-field">
                <Form.Label>Reasoning Effort</Form.Label>
                <Form.Select
                  value={taskCfg.effort || 'low'}
                  onChange={(e) => handleChange(task, 'effort', e.target.value)}
                >
                  {efforts.map((eff) => (
                    <option key={eff} value={eff}>
                      {eff.charAt(0).toUpperCase() + eff.slice(1)}
                    </option>
                  ))}
                </Form.Select>
              </div>

              <div className="np-admin-field">
                <Form.Label>Model Override (optional)</Form.Label>
                <Form.Control
                  type="text"
                  list={`models-${task}`}
                  placeholder="Default CLI model"
                  value={taskCfg.model || ''}
                  onChange={(e) => handleChange(task, 'model', e.target.value)}
                />
                <datalist id={`models-${task}`}>
                  {suggestedModels
                    .filter(Boolean)
                    .map((m) => (
                      <option key={m} value={m} />
                    ))}
                </datalist>
              </div>
            </div>

            <div className="np-admin-field mb-3">
              <Form.Label>Prompt template</Form.Label>
              <Form.Control
                as="textarea"
                rows={8}
                className="np-admin-prompt-textarea"
                value={taskCfg.prompt || ''}
                onChange={(e) => handleChange(task, 'prompt', e.target.value)}
              />
              <small className="text-muted">
                Use {'{{variable}}'} placeholders. Enforced with CLI <code>--json-schema</code> at runtime.
              </small>
            </div>

            <div className="np-admin-config-actions">
              <button
                type="button"
                className="np-btn-primary"
                onClick={() => handleSave(task)}
                disabled={saving[task]}
              >
                {saving[task] ? 'Saving...' : 'Save Settings'}
              </button>
              <button type="button" className="np-btn-outline" onClick={() => handleReset(task)}>
                Reset to Default
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}

// ━━━ Tab 4: Moderation (with Native HTML5 <dialog> confirmation) ━━━

function ModerationTab() {
  const [allTopics, setAllTopics] = useState({});
  const [expandedTopic, setExpandedTopic] = useState(null);
  const [topicArgs, setTopicArgs] = useState([]);
  const [argsLoading, setArgsLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [summarizing, setSummarizing] = useState(null);

  // Native HTML5 <dialog> confirmation state
  const dialogRef = useRef(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  const fetchTopics = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/topics');
      setAllTopics(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  const showMessage = (msg) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(''), 3000);
  };

  const requestDeleteTopic = (scope, topic) => {
    setPendingDelete({ scope, id: topic.id, title: topic.title });
    if (dialogRef.current && typeof dialogRef.current.showModal === 'function') {
      dialogRef.current.showModal();
    }
  };

  const closeDialog = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    setPendingDelete(null);
  };

  const confirmDeleteTopic = async () => {
    if (!pendingDelete) return;
    const { scope, id } = pendingDelete;
    closeDialog();
    try {
      await axios.delete(`/api/admin/topics/${scope}/${id}`);
      showMessage('Topic deleted');
      fetchTopics();
      if (expandedTopic === `${scope}-${id}`) {
        setExpandedTopic(null);
        setTopicArgs([]);
      }
    } catch {
      showMessage('Error deleting topic');
    }
  };

  const handleReSummarize = async (scope, id) => {
    setSummarizing(`${scope}-${id}`);
    try {
      const res = await axios.post(`/api/admin/topics/${scope}/${id}/re-summarize`);
      showMessage(
        res.data?.provider
          ? `Summary regenerated via ${res.data.provider} CLI`
          : 'Summary regenerated'
      );
    } catch {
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
    } catch {
      setTopicArgs([]);
    } finally {
      setArgsLoading(false);
    }
  };

  const handleDeleteArg = async (scope, topicId, argId) => {
    try {
      await axios.delete(`/api/admin/topics/${scope}/${topicId}/arguments/${argId}`);
      setTopicArgs((prev) => prev.filter((a) => a.id !== argId));
      showMessage('Argument deleted');
      fetchTopics();
    } catch {
      showMessage('Error deleting argument');
    }
  };

  return (
    <section>
      <h2 className="np-admin-section-title">Moderation</h2>
      <p className="np-admin-section-desc">
        Inspect topics, remove arguments, or trigger fresh headless CLI summaries.
      </p>

      {actionMsg && (
        <div className="np-toast" role="status" aria-live="polite">
          <IconCheck size={15} />
          {actionMsg}
        </div>
      )}

      {/* Native HTML5 <dialog> confirmation modal */}
      <dialog
        ref={dialogRef}
        className="np-dialog"
        aria-labelledby="delete-dialog-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) closeDialog();
        }}
      >
        <h3 id="delete-dialog-title">Delete Debate Topic?</h3>
        <p>
          Are you sure you want to permanently remove{' '}
          <strong>{pendingDelete?.title}</strong> and all of its arguments? This action cannot be
          undone.
        </p>
        <div className="np-dialog-actions">
          <button type="button" className="np-btn-outline" onClick={closeDialog}>
            Cancel
          </button>
          <button type="button" className="np-btn-danger" onClick={confirmDeleteTopic}>
            <IconTrash size={14} /> Delete Topic
          </button>
        </div>
      </dialog>

      {SCOPES.map((scope) => (
        <div className="np-admin-mod-scope" key={scope}>
          <h3 className="np-admin-mod-scope-title">
            <span>{scope.charAt(0).toUpperCase() + scope.slice(1)}</span>
            <span className="np-pill-tag">{(allTopics[scope] || []).length}</span>
          </h3>

          {(allTopics[scope] || []).length === 0 ? (
            <p className="np-admin-mod-empty">No topics in this scope.</p>
          ) : (
            (allTopics[scope] || []).map((topic) => {
              const key = `${scope}-${topic.id}`;
              const isExpanded = expandedTopic === key;

              return (
                <div className="np-admin-mod-topic" key={topic.id}>
                  <div className="np-admin-mod-topic-row">
                    <button
                      type="button"
                      className={`np-admin-mod-expand${isExpanded ? ' open' : ''}`}
                      onClick={() => handleExpandTopic(scope, topic.id)}
                      aria-expanded={isExpanded}
                      aria-label={`Toggle arguments for ${topic.title}`}
                    >
                      <IconChevronDown size={16} />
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
                        type="button"
                        className="np-btn-ghost"
                        onClick={() => handleReSummarize(scope, topic.id)}
                        disabled={summarizing === key}
                        title="Re-run AI summary"
                      >
                        <IconRefresh size={13} />
                        {summarizing === key ? 'Running...' : 'Re-summarize'}
                      </button>
                      <button
                        type="button"
                        className="np-btn-danger"
                        style={{ padding: '0.38rem 0.85rem', fontSize: '0.8rem' }}
                        onClick={() => requestDeleteTopic(scope, topic)}
                        title="Delete topic"
                      >
                        <IconTrash size={13} /> Delete
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="np-admin-mod-args">
                      {argsLoading ? (
                        <progress className="np-progress" aria-label="Loading arguments" />
                      ) : topicArgs.length === 0 ? (
                        <p className="np-admin-mod-empty mb-0">No arguments for this topic.</p>
                      ) : (
                        topicArgs.map((arg) => (
                          <div
                            className={`np-admin-mod-arg${
                              arg.side === 'for' ? ' np-mod-arg-for' : ' np-mod-arg-against'
                            }`}
                            key={arg.id}
                          >
                            <div className="np-admin-mod-arg-content">
                              <Badge bg={arg.side === 'for' ? 'success' : 'danger'} className="me-2">
                                {arg.side}
                              </Badge>
                              {arg.content}
                            </div>
                            <button
                              type="button"
                              className="np-btn-ghost"
                              onClick={() => handleDeleteArg(scope, topic.id, arg.id)}
                              aria-label="Delete argument"
                              title="Delete argument"
                            >
                              <IconTrash size={13} />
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
    </section>
  );
}

export default AdminPage;
