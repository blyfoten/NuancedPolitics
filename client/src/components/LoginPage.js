import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;

function LoginPage() {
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
      setError(err.response?.data?.message || 'Google sign-in failed');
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
          text: 'signin_with'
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
      const res = await axios.post('/api/auth/login', { email, password });
      login(res.data.token, res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="np-auth-wrapper">
      <div className="np-auth-card">
        <h1>Welcome Back</h1>
        <p className="np-auth-subtitle">Sign in to continue the conversation</p>

        {/* Google Sign-In */}
        <div className="np-google-btn-wrapper" ref={googleBtnRef}></div>

        <div className="np-auth-divider">
          <span>or</span>
        </div>

        {error && <div className="np-auth-error">{error}</div>}

        <Form onSubmit={handleSubmit}>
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
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Form.Group>
          <button type="submit" className="np-btn-primary">Sign In</button>
        </Form>
        <div className="np-auth-link">
          Don't have an account? <Link to="/register">Create one</Link>
        </div>
        <div className="np-auth-link mt-2">
          Your chosen username &amp; posted opinions are public; your email stays private.{' '}
          <Link to="/privacy">Privacy &amp; data deletion</Link>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
