import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';

function ProfilePage() {
  return (
    <div className="np-main">
      <Container className="np-content">
        <Row className="justify-content-center">
          <Col md={8} lg={6}>
            <div className="np-profile-card">
              <div className="np-avatar">G</div>
              <h2 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Guest User</h2>
              <p style={{ color: 'var(--np-text-muted)', marginBottom: '2rem' }}>
                Sign in to view your profile and activity
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '2.5rem' }}>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--np-text)' }}>0</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--np-text-muted)' }}>Topics</div>
                </div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--np-text)' }}>0</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--np-text-muted)' }}>Arguments</div>
                </div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--np-text)' }}>0</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--np-text-muted)' }}>Votes</div>
                </div>
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default ProfilePage;
