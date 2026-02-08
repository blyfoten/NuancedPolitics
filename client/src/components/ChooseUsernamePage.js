import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

function ChooseUsernamePage() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { token, updateUser } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post('/api/auth/set-username',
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
        <h1>Choose a Username</h1>
        <p className="np-auth-subtitle">
          Pick a unique username that will be displayed when you post arguments.
        </p>

        {error && <div className="np-auth-error">{error}</div>}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Username</Form.Label>
            <Form.Control
              type="text"
              placeholder="Enter a unique username (3-30 characters)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={30}
              required
              autoFocus
            />
          </Form.Group>
          <button type="submit" className="np-btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Continue'}
          </button>
        </Form>
      </div>
    </div>
  );
}

export default ChooseUsernamePage;
