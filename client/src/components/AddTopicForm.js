import React, { useState } from 'react';
import { Form } from 'react-bootstrap';
import axios from 'axios';

const MAX_DESC_LEN = 300;

const AddTopicForm = ({ scope, onTopicAdded }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setSubmitting(true);
    setFeedback('');
    try {
      const response = await axios.post('/api/topics', {
        title: title.trim(),
        description: description.trim(),
        scope
      });
      onTopicAdded(response.data);
      setTitle('');
      setDescription('');
      setFeedback('Topic published!');
      setTimeout(() => setFeedback(''), 3000);
    } catch (error) {
      console.error('Error adding topic:', error);
      setFeedback('Could not publish topic. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="np-form-card" aria-labelledby="add-topic-heading">
      <h3 id="add-topic-heading">Start a New Debate</h3>
      <p className="np-form-subtitle">
        Propose a balanced question for the <strong>{scope}</strong> community.
      </p>
      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="topic-title-input">
          <Form.Label>Topic Title</Form.Label>
          <Form.Control
            type="text"
            placeholder="e.g., Carbon Border Adjustments"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            minLength={3}
            maxLength={100}
            required
          />
        </Form.Group>
        <Form.Group className="mb-3" controlId="topic-desc-input">
          <div className="d-flex justify-content-between align-items-center">
            <Form.Label className="mb-1">Framing Question</Form.Label>
            <output htmlFor="topic-desc-input" className="np-char-output">
              {description.length}/{MAX_DESC_LEN}
            </output>
          </div>
          <Form.Control
            as="textarea"
            rows={3}
            placeholder="Frame the issue neutrally so both sides can engage..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            minLength={10}
            maxLength={MAX_DESC_LEN}
            required
          />
        </Form.Group>
        <button type="submit" className="np-btn-primary w-100" disabled={submitting}>
          {submitting ? 'Publishing...' : `Publish to ${scope}`}
        </button>
        {feedback && (
          <div role="status" aria-live="polite" className="mt-2 small text-center" style={{ color: 'var(--np-for)' }}>
            {feedback}
          </div>
        )}
      </Form>
    </aside>
  );
};

export default AddTopicForm;
