import React from 'react';
import { IconGlobe, IconFlag, IconMapPin } from './Icons';

const SCOPES = [
  { key: 'global', label: 'Global', Icon: IconGlobe },
  { key: 'national', label: 'National', Icon: IconFlag },
  { key: 'local', label: 'Local', Icon: IconMapPin }
];

const ScopeSelector = ({ currentScope, onScopeChange }) => {
  return (
    <div className="np-scope-selector" role="tablist" aria-label="Debate scope">
      {SCOPES.map(({ key, label, Icon }) => {
        const active = currentScope === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            className={`np-scope-btn${active ? ' active' : ''}`}
            onClick={() => onScopeChange(key)}
          >
            <Icon size={15} />
            {label}
          </button>
        );
      })}
    </div>
  );
};

export default ScopeSelector;
