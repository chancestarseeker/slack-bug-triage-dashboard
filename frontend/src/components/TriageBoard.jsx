import React from 'react';
import StatusColumn from './StatusColumn.jsx';

const STATUSES = [
  { id: 'investigating', label: 'Investigating', emoji: '👀' },
  { id: 'ticket_filed', label: 'Ticket Filed', emoji: '🎫' },
  { id: 'fixed', label: 'Fixed', emoji: '✅' },
  { id: 'cannot_repro', label: 'Cannot Reproduce', emoji: '🚫' },
];

function TriageBoard({ bugs, isLoading, onUpdateBug }) {
  // Group bugs by status
  const bugsByStatus = STATUSES.reduce((acc, status) => {
    acc[status.id] = bugs.filter((bug) => bug.status === status.id);
    return acc;
  }, {});

  if (isLoading && bugs.length === 0) {
    return (
      <div className="triage-board loading">
        <div className="loading-spinner">Loading bugs...</div>
      </div>
    );
  }

  return (
    <div className="triage-board">
      {STATUSES.map((status) => (
        <StatusColumn
          key={status.id}
          status={status}
          bugs={bugsByStatus[status.id] || []}
          onUpdateBug={onUpdateBug}
        />
      ))}
    </div>
  );
}

export default TriageBoard;
