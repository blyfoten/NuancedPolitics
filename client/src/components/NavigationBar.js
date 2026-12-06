import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { IconScale, IconSun, IconMoon } from './Icons';

function NavigationBar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="np-header">
      <Navbar expand="lg" className="np-navbar">
        <Container>
          <Link to="/" className="np-brand">
            <span className="np-brand-mark">
              <IconScale size={18} />
            </span>
            Nuanced<span>Politics</span>
          </Link>
          <Navbar.Toggle aria-controls="main-nav" />
          <Navbar.Collapse id="main-nav">
            <Nav className="ms-auto align-items-lg-center">
              <Nav.Link as={NavLink} to="/" end>
                Debates
              </Nav.Link>
              <Nav.Link as={NavLink} to="/privacy">
                Privacy
              </Nav.Link>
              <Nav.Link as={NavLink} to="/admin">
                Admin
              </Nav.Link>
              {user ? (
                <>
                  <Nav.Link as={NavLink} to="/profile">
                    <span className="np-nav-user">{user.username || user.email}</span>
                  </Nav.Link>
                  <Nav.Link onClick={handleLogout} className="np-nav-logout">
                    Logout
                  </Nav.Link>
                </>
              ) : (
                <>
                  <Nav.Link as={NavLink} to="/register">
                    Register
                  </Nav.Link>
                  <Nav.Link as={NavLink} to="/login">
                    Login
                  </Nav.Link>
                </>
              )}
              <button
                type="button"
                className="np-theme-toggle"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              >
                {theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
              </button>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </header>
  );
}

export default NavigationBar;
