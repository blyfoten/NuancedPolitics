import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconShield } from './Icons';

const COOKIE_NAME = 'cfor_cookie_consent';

function hasConsentCookie() {
  if (typeof document === 'undefined') return true;
  return /(?:^|; )cfor_cookie_consent=(?:essential|all|1)(?:;|$)/.test(document.cookie);
}

function writeConsentCookie(value) {
  if (typeof document === 'undefined') return;
  const host = window.location.hostname || '';
  const domainPart = host === 'cfor.se' || host.endsWith('.cfor.se') ? '; Domain=.cfor.se' : '';
  const securePart = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_NAME}=${value}${domainPart}; Path=/; Max-Age=31536000; SameSite=Lax${securePart}`;
}

/**
 * GDPR-friendly cookie & visibility consent banner.
 * Automatically defers if cfor-infra's reverse-proxy banner (#cfor-cookie-banner)
 * is already mounted so the user never sees duplicate banners.
 */
function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (hasConsentCookie()) return;

    // Give Nginx-injected /_cfor/cookie-banner.js a moment to mount if hosted on *.cfor.se
    const timer = setTimeout(() => {
      if (!hasConsentCookie() && !document.getElementById('cfor-cookie-banner')) {
        setVisible(true);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const handleChoice = (choice) => {
    writeConsentCookie(choice);
    try {
      localStorage.setItem('np_cookie_consent', choice);
    } catch {}
    setVisible(false);
  };

  return (
    <aside
      className="np-cookie-banner"
      role="dialog"
      aria-live="polite"
      aria-label="Cookies and privacy notice"
    >
      <div className="np-cookie-banner-inner">
        <div className="np-cookie-banner-copy">
          <div className="np-cookie-banner-title">
            <IconShield size={16} />
            <span>Cookies, Sign-In &amp; Public Visibility</span>
          </div>
          <p>
            NuancedPolitics uses strictly necessary cookies and browser storage for Google Sign-In
            sessions, theme settings, and auto-saved drafts — no advertising or tracking cookies.
            Your chosen <strong>username</strong> and <strong>stated opinions</strong> are publicly
            visible, while your email stays private.{' '}
            <Link to="/privacy">Learn more &amp; data controls</Link>.
          </p>
        </div>
        <div className="np-cookie-banner-actions">
          <button
            type="button"
            className="np-btn-outline"
            onClick={() => handleChoice('essential')}
          >
            Essential Only
          </button>
          <button
            type="button"
            className="np-btn-primary"
            onClick={() => handleChoice('all')}
          >
            Accept &amp; Continue
          </button>
        </div>
      </div>
    </aside>
  );
}

export default CookieBanner;
