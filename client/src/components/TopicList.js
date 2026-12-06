import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { IconArrowRight } from './Icons';

const TopicList = ({ scope, topics, updateTopics, searchQuery = '', sortBy = 'default' }) => {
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

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = topics.filter((topic) => {
      if (!q) return true;
      return (
        topic.title.toLowerCase().includes(q) ||
        (topic.description || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'most-active') {
      list = [...list].sort((a, b) => (b.arguments?.length || 0) - (a.arguments?.length || 0));
    } else if (sortBy === 'newest') {
      list = [...list].sort((a, b) => b.id - a.id);
    } else if (sortBy === 'alpha') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [topics, searchQuery, sortBy]);

  const handleTopicClick = (topicId) => {
    navigate(`/topic/${scope}/${topicId}`);
  };

  return (
    <section aria-labelledby="topics-heading">
      <div className="np-section-header" id="topics-heading">
        <span>Active Debates</span>
        <span className="np-section-badge">{scope}</span>
        <span className="np-pill-tag ms-auto">{filteredTopics.length} shown</span>
      </div>

      {loading ? (
        <div>
          {[1, 2, 3].map((i) => (
            <div className="np-card" key={i} aria-hidden="true">
              <div className="np-skeleton" style={{ height: 22, width: '55%', marginBottom: 12 }} />
              <div className="np-skeleton" style={{ height: 14, width: '90%', marginBottom: 8 }} />
              <div className="np-skeleton" style={{ height: 14, width: '68%' }} />
            </div>
          ))}
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="np-empty">
          <p>
            {searchQuery
              ? `No topics matching "${searchQuery}" in ${scope} scope.`
              : 'No topics yet for this scope. Start the conversation!'}
          </p>
        </div>
      ) : (
        filteredTopics.map((topic) => {
          const args = topic.arguments || [];
          const forCount = args.filter((a) => a.side === 'for').length;
          const againstCount = args.filter((a) => a.side === 'against').length;
          const total = forCount + againstCount;
          const forPct = total > 0 ? Math.round((forCount / total) * 100) : 50;

          return (
            <article
              className="np-card np-card-clickable"
              key={topic.id}
              onClick={() => handleTopicClick(topic.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTopicClick(topic.id);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Open debate: ${topic.title}`}
            >
              <div className="np-topic-card-top">
                <h3>{topic.title}</h3>
                <span className="np-card-arrow">
                  <IconArrowRight size={18} />
                </span>
              </div>
              <p>{topic.description}</p>
              <div className="np-topic-card-footer">
                <div className="np-topic-counts">
                  <span>{total} {total === 1 ? 'argument' : 'arguments'}</span>
                  {total > 0 && (
                    <>
                      <span className="np-stat-for">{forCount} for</span>
                      <span className="np-stat-against">{againstCount} against</span>
                    </>
                  )}
                </div>
                {total > 0 && (
                  <div className="np-mini-meter-wrap" title={`${forPct}% in favor vs ${100 - forPct}% against`}>
                    <div className="np-mini-bar" aria-hidden="true">
                      <div className="np-mini-bar-for" style={{ width: `${forPct}%` }} />
                      <div className="np-mini-bar-against" style={{ width: `${100 - forPct}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })
      )}
    </section>
  );
};

export default TopicList;
