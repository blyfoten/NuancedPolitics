import React, { useState } from 'react';
import { Form } from 'react-bootstrap';
import axios from 'axios';

const AddTopicForm = ({ scope, onTopicAdded }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await axios.post('/api/topics', { title, description, scope });
      onTopicAdded(response.data);
      setTitle('');
      setDescription('');
    } catch (error) {
      console.error('Error adding topic:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="np-form-card">
      <h3>Start a New Discussion</h3>
      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3">
          <Form.Label>Title</Form.Label>
          <Form.Control
            type="text"
            placeholder="Enter a topic title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Description</Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            placeholder="Describe the topic for debate..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </Form.Group>
        <button type="submit" className="np-btn-primary" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add Topic'}
        </button>
      </Form>
    </div>
  );
};

export default AddTopicForm;
