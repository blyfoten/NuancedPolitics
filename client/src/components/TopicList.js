import React, { useEffect } from 'react';
import axios from 'axios';

const TopicList = ({ scope, topics, setTopics }) => {
  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const response = await axios.get(`/topics/${scope}`);
        setTopics(response.data);
      } catch (error) {
        console.error('Error fetching topics:', error);
      }
    };
    fetchTopics();
  }, [scope, setTopics]);

  return (
    <div>
      <h2>Topics ({scope})</h2>
      <ul>
        {topics.map(topic => (
          <li key={topic.id}>
            <h3>{topic.title}</h3>
            <p>{topic.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TopicList;
