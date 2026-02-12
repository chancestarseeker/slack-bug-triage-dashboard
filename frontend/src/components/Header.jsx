import React from 'react';

const PRIORITIES = ['', 'low', 'medium', 'high', 'resolved'];
const ENVIRONMENTS = ['', 'prod', 'dev', 'stg', 'all'];

function Header({ stats, filters, onFilterChange }) {
  return (
    <header className="header">
      <div className="header-title">
        <h1>🐛 QA Triage Dashboard</h1>
        {stats && (
          <div className="header-stats">
            <span className="stat">
              <strong>{stats.total}</strong> total
            </span>
            <span className="stat">
              <strong>{stats.recentCount}</strong> last 24h
            </span>
            <span className="stat investigating">
              <strong>{stats.byStatus?.investigating || 0}</strong> investigating
            </span>
            <span className="stat ticket-filed">
              <strong>{stats.byStatus?.ticket_filed || 0}</strong> ticketed
            </span>
          </div>
        )}
      </div>
      <div className="header-filters">
        <label>
          Priority:
          <select
            value={filters.priority}
            onChange={(e) => onFilterChange('priority', e.target.value)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p || 'All'}
              </option>
            ))}
          </select>
        </label>
        <label>
          Environment:
          <select
            value={filters.environment}
            onChange={(e) => onFilterChange('environment', e.target.value)}
          >
            {ENVIRONMENTS.map((e) => (
              <option key={e} value={e}>
                {e || 'All'}
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}

export default Header;
