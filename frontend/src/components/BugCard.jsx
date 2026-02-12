import React, { useState } from 'react';

const PRIORITY_COLORS = {
  low: '#4ECDC4',      // Teal
  medium: '#F4A460',   // Yellow/Sandy
  high: '#6B7280',     // Gray
  resolved: '#22C55E', // Green
};

const ENV_COLORS = {
  prod: '#EF4444',   // Red
  dev: '#3B82F6',    // Blue
  stg: '#8B5CF6',    // Purple
  all: '#F97316',    // Orange
};

const STATUSES = ['investigating', 'ticket_filed', 'fixed', 'cannot_repro'];
const PRIORITIES = ['low', 'medium', 'high', 'resolved'];

function BugCard({ bug, onUpdateBug }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const borderColor = PRIORITY_COLORS[bug.priority] || PRIORITY_COLORS.medium;
  const envColor = ENV_COLORS[bug.environment] || ENV_COLORS.all;

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleStatusChange = (e) => {
    onUpdateBug(bug.id, { status: e.target.value });
  };

  const handlePriorityChange = (e) => {
    onUpdateBug(bug.id, { priority: e.target.value });
  };

  return (
    <div
      className="bug-card"
      style={{ borderLeftColor: borderColor }}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      <div className="bug-card-header">
        <span className="bug-id">#{bug.id}</span>
        <span
          className="bug-env"
          style={{ backgroundColor: envColor }}
        >
          {bug.environment}
        </span>
      </div>
      <h3 className="bug-title">{bug.title}</h3>
      <div className="bug-meta">
        <span className="bug-reporter">{bug.reporter_name}</span>
        <span className="bug-date">{formatDate(bug.created_at)}</span>
      </div>

      {isExpanded && (
        <div className="bug-details" onClick={(e) => e.stopPropagation()}>
          {bug.description && bug.description !== bug.title && (
            <p className="bug-description">{bug.description}</p>
          )}
          <div className="bug-actions">
            <label>
              Status:
              <select value={bug.status} onChange={handleStatusChange}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Priority:
              <select value={bug.priority} onChange={handlePriorityChange}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {bug.ticket_url && (
            <a
              href={bug.ticket_url}
              target="_blank"
              rel="noopener noreferrer"
              className="bug-ticket-link"
            >
              View Ticket
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default BugCard;
