import React, { useState } from 'react';
import axios from 'axios';

const AddTopicForm = ({ scope, onTopicAdded }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/topics', { title, description, scope });
      onTopicAdded(response.data);
      setTitle('');
      setDescription('');
    } catch (error) {
      console.error('Error adding topic:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h3>Add New Topic</h3>
      <div>
        <label htmlFor="title">Title:</label>
        <input
          type="text"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="description">Description:</label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <button type="submit">Add Topic</button>
    </form>
  );
};

export default AddTopicForm;
