import React, { useEffect, useState } from 'react';
import { Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const TopicList = ({ scope, topics, updateTopics }) => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTopics = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`/api/topics/${scope}`);
        updateTopics(response.data);
      } catch (error) {
        console.error('Error fetching topics:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTopics();
  }, [scope, updateTopics]);

  const handleTopicClick = (topicId) => {
    navigate(`/topic/${scope}/${topicId}`);
  };

  return (
    <div>
      <div className="np-section-header">
        Topics <Badge>{scope}</Badge>
      </div>

      {loading ? (
        <div className="np-empty">
          <p>Loading topics...</p>
        </div>
      ) : topics.length === 0 ? (
        <div className="np-empty">
          <div className="np-empty-icon">&#128172;</div>
          <p>No topics yet for this scope. Start the conversation!</p>
        </div>
      ) : (
        topics.map(topic => (
          <div
            className="np-card np-card-clickable"
            key={topic.id}
            onClick={() => handleTopicClick(topic.id)}
          >
            <h3>{topic.title}</h3>
            <p>{topic.description}</p>
            <span className="np-card-arrow">&rarr;</span>
          </div>
        ))
      )}
    </div>
  );
};

export default TopicList;
