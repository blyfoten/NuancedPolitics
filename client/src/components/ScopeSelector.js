import React from 'react';

const scopes = [
  { key: 'global', label: 'Global' },
  { key: 'national', label: 'National' },
  { key: 'local', label: 'Local' },
];

const ScopeSelector = ({ currentScope, onScopeChange }) => {
  return (
    <div className="np-scope-selector">
      {scopes.map(({ key, label }) => (
        <button
          key={key}
          className={`np-scope-btn${currentScope === key ? ' active' : ''}`}
          onClick={() => onScopeChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

export default ScopeSelector;
