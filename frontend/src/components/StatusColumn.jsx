import React from 'react';
import BugCard from './BugCard.jsx';

function StatusColumn({ status, bugs, onUpdateBug }) {
  return (
    <div className="status-column">
      <div className="column-header">
        <span className="column-emoji">{status.emoji}</span>
        <h2>{status.label}</h2>
        <span className="column-count">{bugs.length}</span>
      </div>
      <div className="column-content">
        {bugs.length === 0 ? (
          <div className="empty-column">No bugs</div>
        ) : (
          bugs.map((bug) => (
            <BugCard key={bug.id} bug={bug} onUpdateBug={onUpdateBug} />
          ))
        )}
      </div>
    </div>
  );
}

export default StatusColumn;
