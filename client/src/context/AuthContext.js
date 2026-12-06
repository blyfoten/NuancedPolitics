import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

function applyAxiosAuthHeader(token) {
  if (token) {
    axios.defaults.headers.common['x-auth-token'] = token;
  } else {
    delete axios.defaults.headers.common['x-auth-token'];
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isSso, setIsSso] = useState(false);
  const [needsUsername, setNeedsUsername] = useState(false);
  const [loading, setLoading] = useState(true);

  const login = useCallback((newToken, newUser, options = {}) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    applyAxiosAuthHeader(newToken);
    setToken(newToken);
    setUser(newUser);
    setIsSso(Boolean(options.sso));
    setNeedsUsername(Boolean(options.needsUsername || !newUser?.username));
  }, []);

  const clearAllLocalData = useCallback(() => {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (
          k === 'token' ||
          k === 'user' ||
          k?.startsWith('np_draft_') ||
          k?.startsWith('np_votes_')
        ) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
    applyAxiosAuthHeader(null);
    setToken(null);
    setUser(null);
    setNeedsUsername(false);
  }, []);

  const logout = useCallback(() => {
    const wasSso = isSso;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    applyAxiosAuthHeader(null);
    setToken(null);
    setUser(null);
    setIsSso(false);
    setNeedsUsername(false);

    // If signed in via cfor-infra central Google SSO, also clear the .cfor.se SSO cookie
    if (wasSso && typeof window !== 'undefined' && window.location.hostname.endsWith('.cfor.se')) {
      window.location.href = `https://auth.cfor.se/oauth2/sign_out?rd=${encodeURIComponent(window.location.origin)}`;
    }
  }, [isSso]);

  const updateUser = useCallback((updatedUser) => {
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    setNeedsUsername(!updatedUser?.username);
  }, []);

  // On mount, check reverse-proxy Google SSO first, then fall back to localStorage
  useEffect(() => {
    let active = true;

    async function initAuth() {
      try {
        const ssoRes = await axios.get('/api/auth/sso');
        if (active && ssoRes.data?.sso && ssoRes.data?.token && ssoRes.data?.user) {
          login(ssoRes.data.token, ssoRes.data.user, {
            sso: true,
            needsUsername: ssoRes.data.needsUsername
          });
          setLoading(false);
          return;
        }
      } catch {
        // Not behind SSO proxy or offline; fall back to localStorage
      }

      if (!active) return;

      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      if (savedToken && savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser);
          applyAxiosAuthHeader(savedToken);
          setToken(savedToken);
          setUser(parsedUser);
          setNeedsUsername(!parsedUser?.username);
        } catch {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
      }
      setLoading(false);
    }

    initAuth();
    return () => {
      active = false;
    };
  }, [login]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isSso,
        needsUsername,
        loading,
        login,
        logout,
        updateUser,
        clearAllLocalData
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
