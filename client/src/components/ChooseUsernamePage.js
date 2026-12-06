import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { IconEye } from './Icons';

function ChooseUsernamePage() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { token, user, updateUser } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(
        '/api/auth/set-username',
        { username: username.trim() },
        { headers: { 'x-auth-token': token } }
      );
      updateUser(res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to set username');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="np-auth-wrapper">
      <div className="np-auth-card">
        <h1>Choose Your Public Username</h1>
        <p className="np-auth-subtitle">
          Signed in{user?.email ? ` as ${user.email}` : ''}. Pick the display name that will appear
          alongside your debate contributions.
        </p>

        <div className="np-visibility-notice mb-3">
          <IconEye size={16} />
          <div>
            <strong>How visibility works:</strong> Your chosen <strong>username</strong> and any{' '}
            <strong>opinions you post</strong> are publicly visible to all visitors and included in
            AI summaries. Your email address stays private. Use a pseudonym if you prefer, and you
            can delete your opinions or account anytime in <Link to="/profile">Profile</Link>.
          </div>
        </div>

        {error && <div className="np-auth-error">{error}</div>}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Public Username</Form.Label>
            <Form.Control
              type="text"
              placeholder="e.g., CivicThinker (3–30 characters)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={30}
              required
              autoFocus
            />
          </Form.Group>
          <button type="submit" className="np-btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Username & Enter'}
          </button>
        </Form>

        <div className="np-auth-link">
          <Link to="/privacy">Read Privacy &amp; Data Policy</Link>
        </div>
      </div>
    </div>
  );
}

export default ChooseUsernamePage;
