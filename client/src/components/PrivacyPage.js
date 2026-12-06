import React from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { IconShield, IconEye, IconTrash } from './Icons';

function PrivacyPage() {
  const { user } = useAuth();

  return (
    <div>
      <section className="np-topic-header" aria-labelledby="privacy-title">
        <Container>
          <div className="np-hero-eyebrow">
            <IconShield size={14} />
            Transparency &amp; User Control
          </div>
          <h1 id="privacy-title">Privacy, Visibility &amp; Your Data</h1>
          <p className="np-topic-short-desc">
            Clear rules on what everyone can see when you participate in debates, what stays
            private, which cookies we use, and how to delete your data at any time.
          </p>
        </Container>
      </section>

      <Container className="np-content">
        <Row className="g-4">
          <Col lg={6}>
            <article className="np-card h-100">
              <div className="np-privacy-card-head">
                <span className="np-privacy-icon np-privacy-icon-public">
                  <IconEye size={18} />
                </span>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                    What Is Publicly Visible
                  </h2>
                  <span className="small text-muted">Shown to anyone viewing debates</span>
                </div>
              </div>
              <ul className="np-privacy-list">
                <li>
                  <strong>Your chosen username:</strong> Displayed directly next to every opinion
                  (argument) you publish. You are encouraged to pick a pseudonym if you prefer not
                  to share your real name.
                </li>
                <li>
                  <strong>Your stated opinions:</strong> The text of each argument you submit,
                  which side you chose (<em>In Favor</em> or <em>Against</em>), the timestamp, and
                  its aggregate vote score.
                </li>
                <li>
                  <strong>AI Debate Analysis:</strong> Your stated opinions are synthesized by our
                  server-side AI analyzer into anonymized bullet points and the debate balance
                  verdict.
                </li>
              </ul>
            </article>
          </Col>

          <Col lg={6}>
            <article className="np-card h-100">
              <div className="np-privacy-card-head">
                <span className="np-privacy-icon np-privacy-icon-private">
                  <IconShield size={18} />
                </span>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                    What Stays Strictly Private
                  </h2>
                  <span className="small text-muted">Never displayed publicly on debate pages</span>
                </div>
              </div>
              <ul className="np-privacy-list">
                <li>
                  <strong>Your email address &amp; Google account:</strong> Used only to
                  authenticate you via Google Sign-In (or email/password). It is never shown next
                  to your posts.
                </li>
                <li>
                  <strong>Your individual votes:</strong> Only combined vote totals appear on
                  arguments — other users cannot see which arguments you upvoted or downvoted.
                </li>
                <li>
                  <strong>Draft arguments:</strong> Unsubmitted drafts stay locally in your own
                  browser&apos;s <code>localStorage</code> and are never sent to the server until
                  you press <em>Post Argument</em>.
                </li>
              </ul>
            </article>
          </Col>

          <Col lg={6}>
            <article className="np-card h-100">
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.75rem' }}>
                Cookies &amp; Browser Storage
              </h2>
              <p className="mb-3">
                We use only strictly necessary cookies and local storage to operate the platform.
                We do <strong>not</strong> use advertising, analytics, or cross-site tracking
                cookies.
              </p>
              <ul className="np-privacy-list">
                <li>
                  <code>_oauth2_proxy</code> (HTTP-only cookie on <code>.cfor.se</code>): Keeps
                  your Google Sign-In session active across sign-ins.
                </li>
                <li>
                  <code>cfor_cookie_consent</code>: Remembers that you acknowledged the cookie
                  notice.
                </li>
                <li>
                  <code>localStorage</code> (<code>token</code>, <code>np_theme</code>,{' '}
                  <code>np_draft_*</code>, <code>np_votes_*</code>): Stores your session token,
                  light/dark preference, and unsent drafts locally on your device.
                </li>
              </ul>
            </article>
          </Col>

          <Col lg={6}>
            <article className="np-card h-100">
              <div className="np-privacy-card-head">
                <span className="np-privacy-icon np-privacy-icon-danger">
                  <IconTrash size={18} />
                </span>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                    Export or Delete Your Data
                  </h2>
                  <span className="small text-muted">Full self-service control</span>
                </div>
              </div>
              <p className="mb-3">
                You can download a JSON copy of your profile and stated opinions, erase all of your
                posted opinions while keeping your account, or permanently delete your account and
                every opinion you posted — immediately and without contacting an admin.
              </p>
              <div className="d-flex gap-2 flex-wrap">
                <Link to="/profile" className="np-btn-primary text-decoration-none">
                  {user ? 'Manage or Delete My Data' : 'Go to Profile & Data Controls'}
                </Link>
                <Link to="/" className="np-btn-outline text-decoration-none">
                  Back to Debates
                </Link>
              </div>
            </article>
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default PrivacyPage;
