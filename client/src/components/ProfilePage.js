import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Badge } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  IconSun,
  IconMoon,
  IconEye,
  IconShield,
  IconDownload,
  IconTrash,
  IconCheck
} from './Icons';

function ProfilePage() {
  const { user, token, isSso, clearAllLocalData } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [myArguments, setMyArguments] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Native HTML5 <dialog> confirmation for deletion actions
  const deleteDialogRef = useRef(null);
  const [deleteMode, setDeleteMode] = useState(null); // 'arguments' | 'account'

  const showStatus = useCallback((msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  }, []);

  const fetchMyData = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const res = await axios.get('/api/auth/me', {
        headers: { 'x-auth-token': token }
      });
      setMyArguments(res.data?.arguments || []);
    } catch (err) {
      console.error('Error loading profile data:', err);
    } finally {
      setLoadingData(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      fetchMyData();
    }
  }, [user, token, fetchMyData]);

  // Read client-side HTML5 localStorage activity (saved drafts & votes)
  const localStats = useMemo(() => {
    let drafts = 0;
    let votesCast = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (key.startsWith('np_draft_')) drafts += 1;
        if (key.startsWith('np_votes_')) {
          const obj = JSON.parse(localStorage.getItem(key) || '{}');
          votesCast += Object.keys(obj).length;
        }
      }
    } catch {}
    return { drafts, votesCast };
  }, [statusMsg]);

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        username: user?.username || null,
        email: user?.email || null,
        authProvider: user?.authProvider || 'local'
      },
      statedOpinions: myArguments
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nuancedpolitics-data-${(user?.username || 'user').replace(/[^a-z0-9_-]/gi, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showStatus('Downloaded your personal data archive (JSON)');
  };

  const openDeleteDialog = (mode) => {
    setDeleteMode(mode);
    setErrorMsg('');
    if (deleteDialogRef.current && typeof deleteDialogRef.current.showModal === 'function') {
      deleteDialogRef.current.showModal();
    }
  };

  const closeDeleteDialog = () => {
    if (deleteDialogRef.current?.open) {
      deleteDialogRef.current.close();
    }
    setDeleteMode(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteMode || !token) return;
    setDeleting(true);
    setErrorMsg('');

    try {
      if (deleteMode === 'arguments') {
        const res = await axios.delete('/api/auth/me/arguments', {
          headers: { 'x-auth-token': token }
        });
        setMyArguments([]);
        closeDeleteDialog();
        showStatus(res.data?.message || 'Deleted your stated opinions');
      } else if (deleteMode === 'account') {
        await axios.delete('/api/auth/me', {
          headers: { 'x-auth-token': token }
        });
        closeDeleteDialog();
        clearAllLocalData();
        if (isSso && typeof window !== 'undefined' && window.location.hostname.endsWith('.cfor.se')) {
          window.location.href = `https://auth.cfor.se/oauth2/sign_out?rd=${encodeURIComponent(window.location.origin)}`;
        } else {
          navigate('/');
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to delete data. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const displayName = user?.username || user?.email || 'Guest User';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <Container className="np-content">
      <Row className="justify-content-center g-4">
        <Col lg={8}>
          <section className="np-profile-card" aria-labelledby="profile-heading">
            <div className="np-avatar" aria-hidden="true">
              {initial}
            </div>
            <h1 id="profile-heading" style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              {displayName}
            </h1>
            <p style={{ color: 'var(--np-text-muted)', marginBottom: '1rem' }}>
              {user
                ? `${user.email} (private — never shown publicly)`
                : 'Sign in to participate in structured debates and manage your data.'}
            </p>

            <div className="np-profile-stats">
              <div>
                <div className="np-profile-stat-val">{myArguments.length}</div>
                <div className="np-profile-stat-label">Stated Opinions</div>
              </div>
              <div>
                <div className="np-profile-stat-val">{localStats.votesCast}</div>
                <div className="np-profile-stat-label">Votes Cast</div>
              </div>
              <div>
                <div className="np-profile-stat-val">{localStats.drafts}</div>
                <div className="np-profile-stat-label">Local Drafts</div>
              </div>
            </div>

            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="np-btn-outline" onClick={toggleTheme}>
                {theme === 'dark' ? <IconSun size={15} /> : <IconMoon size={15} />}
                Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
              </button>
              {user && !user.username && (
                <Link to="/choose-username" className="np-btn-primary text-decoration-none">
                  Set Public Username
                </Link>
              )}
              {!user && (
                <Link to="/login" className="np-btn-primary text-decoration-none">
                  Sign In
                </Link>
              )}
            </div>
          </section>

          {/* Public Visibility Explanation */}
          <section className="np-card mt-4" aria-labelledby="visibility-heading">
            <div className="np-privacy-card-head">
              <span className="np-privacy-icon np-privacy-icon-public">
                <IconEye size={18} />
              </span>
              <div>
                <h2 id="visibility-heading" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                  How Your Username &amp; Stated Opinions Are Visible
                </h2>
                <span className="small text-muted">
                  Read full details on our <Link to="/privacy">Privacy &amp; Visibility page</Link>
                </span>
              </div>
            </div>
            <ul className="np-privacy-list mb-0">
              <li>
                <strong>Public:</strong> Your chosen username (
                <code>{user?.username || 'not set yet'}</code>) and every opinion you post appear
                publicly next to each other on debate pages and feed into the AI Debate Analysis.
              </li>
              <li>
                <strong>Private:</strong> Your Google email address (
                <code>{user?.email || 'private'}</code>) and individual vote history are never
                displayed publicly.
              </li>
            </ul>
          </section>

          {/* User's Stated Opinions */}
          {user && (
            <section className="np-card mt-4" aria-labelledby="my-opinions-heading">
              <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <h2 id="my-opinions-heading" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                  Your Publicly Stated Opinions ({myArguments.length})
                </h2>
              </div>

              {loadingData ? (
                <progress className="np-progress" aria-label="Loading your opinions" />
              ) : myArguments.length === 0 ? (
                <p className="text-muted mb-0">
                  You haven&apos;t posted any arguments yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {myArguments.map((arg) => (
                    <div
                      key={`${arg.scope}-${arg.topicId}-${arg.id}`}
                      className={`np-admin-mod-arg ${
                        arg.side === 'for' ? 'np-mod-arg-for' : 'np-mod-arg-against'
                      }`}
                    >
                      <div className="np-admin-mod-arg-content">
                        <div className="mb-1 d-flex align-items-center gap-2 flex-wrap">
                          <Badge bg={arg.side === 'for' ? 'success' : 'danger'}>{arg.side}</Badge>
                          <Link
                            to={`/topic/${arg.scope}/${arg.topicId}`}
                            className="fw-semibold text-decoration-none"
                          >
                            {arg.topicTitle}
                          </Link>
                          <span className="small text-muted">({arg.scope})</span>
                        </div>
                        <div>{arg.content}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Self-Service Data Export & Deletion */}
          {user && (
            <section className="np-card np-danger-card mt-4" aria-labelledby="data-controls-heading">
              <div className="np-privacy-card-head">
                <span className="np-privacy-icon np-privacy-icon-danger">
                  <IconShield size={18} />
                </span>
                <div>
                  <h2 id="data-controls-heading" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                    Your Data &amp; Account Controls
                  </h2>
                  <span className="small text-muted">
                    Export a copy of your data or erase it permanently at any time
                  </span>
                </div>
              </div>

              {errorMsg && <div className="np-admin-error mb-3">{errorMsg}</div>}

              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="np-btn-outline" onClick={handleExportData}>
                  <IconDownload size={15} />
                  Export My Data (JSON)
                </button>

                <button
                  type="button"
                  className="np-btn-outline"
                  disabled={myArguments.length === 0}
                  onClick={() => openDeleteDialog('arguments')}
                >
                  <IconTrash size={14} />
                  Delete My Stated Opinions
                </button>

                <button
                  type="button"
                  className="np-btn-danger"
                  onClick={() => openDeleteDialog('account')}
                >
                  <IconTrash size={14} />
                  Delete Account &amp; All Data
                </button>
              </div>
            </section>
          )}
        </Col>
      </Row>

      {/* Native HTML5 <dialog> Confirmation Modal */}
      <dialog
        ref={deleteDialogRef}
        className="np-dialog"
        aria-labelledby="profile-delete-title"
        onClick={(e) => {
          if (e.target === deleteDialogRef.current) closeDeleteDialog();
        }}
      >
        <h3 id="profile-delete-title">
          {deleteMode === 'account'
            ? 'Permanently Delete Account & All Data?'
            : 'Delete All Your Stated Opinions?'}
        </h3>
        <p>
          {deleteMode === 'account' ? (
            <>
              This will permanently delete your account (<strong>{user?.email}</strong>), remove{' '}
              <strong>{myArguments.length}</strong> publicly stated{' '}
              {myArguments.length === 1 ? 'opinion' : 'opinions'}, clear your local drafts and
              votes, and sign you out. This cannot be undone.
            </>
          ) : (
            <>
              This will permanently remove all <strong>{myArguments.length}</strong> opinions you
              have posted across all debate topics while keeping your account active. This cannot
              be undone.
            </>
          )}
        </p>
        <div className="np-dialog-actions">
          <button type="button" className="np-btn-outline" onClick={closeDeleteDialog} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="np-btn-danger" onClick={handleConfirmDelete} disabled={deleting}>
            <IconTrash size={14} />
            {deleting
              ? 'Deleting...'
              : deleteMode === 'account'
              ? 'Yes, Delete Everything'
              : 'Yes, Delete My Opinions'}
          </button>
        </div>
      </dialog>

      {statusMsg && (
        <div className="np-toast" role="status" aria-live="polite">
          <IconCheck size={15} />
          {statusMsg}
        </div>
      )}
    </Container>
  );
}

export default ProfilePage;
