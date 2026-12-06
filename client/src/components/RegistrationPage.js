import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;

function RegistrationPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();
  const googleBtnRef = useRef(null);

  const handleGoogleResponse = useCallback(async (response) => {
    try {
      const res = await axios.post('/api/auth/google', {
        idToken: response.credential
      });
      login(res.data.token, res.data.user);
      if (res.data.needsUsername) {
        navigate('/choose-username');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-up failed');
    }
  }, [navigate, login]);

  useEffect(() => {
    const initGoogle = () => {
      if (window.google && googleBtnRef.current) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse
        });
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: '100%',
          text: 'signup_with'
        });
      }
    };

    if (window.google) {
      initGoogle();
    } else {
      const interval = setInterval(() => {
        if (window.google) {
          clearInterval(interval);
          initGoogle();
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, [handleGoogleResponse]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await axios.post('/api/auth/register', { username, email, password });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="np-auth-wrapper">
      <div className="np-auth-card">
        <h1>Create Account</h1>
        <p className="np-auth-subtitle">Join the conversation today</p>

        {/* Google Sign-Up */}
        <div className="np-google-btn-wrapper" ref={googleBtnRef}></div>

        <div className="np-auth-divider">
          <span>or</span>
        </div>

        {error && <div className="np-auth-error">{error}</div>}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Username</Form.Label>
            <Form.Control
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Email address</Form.Label>
            <Form.Control
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Password</Form.Label>
            <Form.Control
              type="password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Form.Group>
          <button type="submit" className="np-btn-primary">Create Account</button>
        </Form>
        <div className="np-auth-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
        <div className="np-auth-link mt-2">
          Your chosen username &amp; posted opinions are public; your email stays private.{' '}
          <Link to="/privacy">Privacy &amp; data deletion</Link>
        </div>
      </div>
    </div>
  );
}

export default RegistrationPage;
