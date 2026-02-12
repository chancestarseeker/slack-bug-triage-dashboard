-- SQLite schema for QA Triage System

CREATE TABLE IF NOT EXISTS bugs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slack_message_ts TEXT UNIQUE NOT NULL,
    slack_channel_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    reporter_id TEXT NOT NULL,
    reporter_name TEXT,
    status TEXT DEFAULT 'investigating',
    priority TEXT DEFAULT 'medium',
    environment TEXT DEFAULT 'all',
    ticket_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bugs_status ON bugs(status);
CREATE INDEX IF NOT EXISTS idx_bugs_priority ON bugs(priority);
CREATE INDEX IF NOT EXISTS idx_bugs_channel ON bugs(slack_channel_id);
CREATE INDEX IF NOT EXISTS idx_bugs_message_ts ON bugs(slack_message_ts)
