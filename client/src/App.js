import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Container } from 'react-bootstrap';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import NavigationBar from './components/NavigationBar';
import CookieBanner from './components/CookieBanner';

import HomePage from './components/HomePage';
import TopicPage from './components/TopicPage';
import AdminPage from './components/AdminPage';
import ProfilePage from './components/ProfilePage';
import PrivacyPage from './components/PrivacyPage';
import RegistrationPage from './components/RegistrationPage';
import LoginPage from './components/LoginPage';
import ChooseUsernamePage from './components/ChooseUsernamePage';

function UsernameGate() {
  const { user, needsUsername, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (
      !loading &&
      user &&
      needsUsername &&
      location.pathname !== '/choose-username' &&
      location.pathname !== '/privacy' &&
      location.pathname !== '/profile'
    ) {
      navigate('/choose-username', { replace: true });
    }
  }, [loading, user, needsUsername, location.pathname, navigate]);

  return null;
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <UsernameGate />
          <div className="np-app-shell">
            <a href="#main-content" className="np-skip-link">
              Skip to main content
            </a>
            <NavigationBar />
            <main id="main-content" className="np-main">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/topic/:scope/:id" element={<TopicPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/register" element={<RegistrationPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/choose-username" element={<ChooseUsernamePage />} />
              </Routes>
            </main>
            <footer className="np-footer">
              <Container className="np-footer-inner">
                <span>
                  &copy; {new Date().getFullYear()} NuancedPolitics &mdash; Structured civic debate platform.
                </span>
                <div className="np-footer-pills">
                  <Link to="/privacy" className="np-pill-tag text-decoration-none">
                    Privacy &amp; Visibility
                  </Link>
                  <Link to="/profile" className="np-pill-tag text-decoration-none">
                    Manage / Delete My Data
                  </Link>
                  <span className="np-pill-tag">Headless agy / claude CLI</span>
                </div>
              </Container>
            </footer>
            <CookieBanner />
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
