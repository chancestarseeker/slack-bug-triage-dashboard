# Slack QA Triage System - Implementation Plan

## Overview
Build a Slack Bot + Web Dashboard for QA bug triage with the following components:
- **Slack Bot**: Monitors channels, tracks bugs via emoji reactions
- **Web Dashboard**: Visual Kanban-style board showing triage status
- **Backend API**: Node.js/Express serving both Slack events and dashboard API
- **Database**: SQLite for persistent storage

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────┐
│   Slack     │────▶│  Node.js Server  │────▶│   SQLite    │
│  Webhooks   │     │   (Express)      │     │   Database  │
└─────────────┘     └────────┬─────────┘     └─────────────┘
                             │
                             ▼
                    ┌────────────────┐
                    │  React SPA     │
                    │  (Dashboard)   │
                    └────────────────┘
```

## Project Structure

```
/workspace/
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── index.js           # Express server entry
│   │   ├── config.js          # Environment config
│   │   ├── db/
│   │   │   ├── schema.sql     # SQLite schema
│   │   │   └── database.js    # DB connection & queries
│   │   ├── slack/
│   │   │   ├── bot.js         # Slack bot setup
│   │   │   ├── events.js      # Event handlers (messages, reactions)
│   │   │   └── commands.js    # Slash command handlers
│   │   └── api/
│   │       └── routes.js      # REST API for dashboard
│   └── data/
│       └── triage.db          # SQLite database file
├── frontend/
│   ├── package.json
│   ├── src/
│   │   ├── index.jsx
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── TriageBoard.jsx    # Main Kanban board
│   │   │   ├── BugCard.jsx        # Individual bug card
│   │   │   ├── StatusColumn.jsx   # Column by status
│   │   │   └── Header.jsx
│   │   ├── hooks/
│   │   │   └── useTriageData.js   # Data fetching hook
│   │   └── styles/
│   │       └── main.css
│   └── public/
│       └── index.html
└── .env.example                    # Environment template
```

## Data Model

### `bugs` table
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PRIMARY KEY | Auto-increment ID |
| slack_message_ts | TEXT UNIQUE | Slack message timestamp (unique identifier) |
| slack_channel_id | TEXT | Channel where bug was reported |
| title | TEXT | Bug title (first line of message) |
| description | TEXT | Full message content |
| reporter_id | TEXT | Slack user ID |
| reporter_name | TEXT | Slack user display name |
| status | TEXT | investigating, ticket_filed, fixed, cannot_repro |
| priority | TEXT | low, medium, high, resolved |
| environment | TEXT | prod, dev, stg, all |
| ticket_url | TEXT | Link to filed ticket (Jira, Linear, etc.) |
| created_at | DATETIME | When bug was reported |
| updated_at | DATETIME | Last status change |

## Priority & Border Color Mapping
| Priority | Border Color | Hex |
|----------|-------------|-----|
| low | Teal | #4ECDC4 |
| medium | Yellow | #F4A460 |
| high | Gray | #6B7280 |
| resolved | Green | #22C55E |

## Status & Emoji Mapping
| Status | Emoji | Unicode |
|--------|-------|---------|
| investigating | eyes | :eyes: |
| ticket_filed | ticket | :ticket: |
| fixed | white_check_mark | :white_check_mark: |
| cannot_repro | no_entry_sign | :no_entry_sign: |

## Environment Badge Mapping
| Environment | Badge Color |
|-------------|-------------|
| prod | Red (#EF4444) |
| dev | Blue (#3B82F6) |
| stg | Purple (#8B5CF6) |
| all | Orange (#F97316) |

## Implementation Tasks

### Phase 1: Backend Setup
1. Initialize Node.js project with dependencies
2. Create SQLite database schema
3. Implement database connection and query helpers

### Phase 2: Slack Bot Integration
4. Set up Slack Bolt framework
5. Implement message event handler (detect bug reports)
6. Implement reaction event handlers (status updates)
7. Add slash commands (/triage-status, /triage-set-priority)

### Phase 3: REST API
8. Create API routes for dashboard
   - GET /api/bugs - List all bugs with filters
   - GET /api/bugs/:id - Get single bug
   - PATCH /api/bugs/:id - Update bug (priority, status)
   - GET /api/stats - Dashboard statistics

### Phase 4: Frontend Dashboard
9. Initialize React app with Vite
10. Build TriageBoard component (Kanban layout)
11. Build BugCard component with colored borders
12. Implement real-time updates (polling or WebSocket)
13. Add filtering and sorting controls

### Phase 5: Integration & Polish
14. Environment variable configuration
15. Docker Compose for full stack
16. README with setup instructions

## Slack Bot Behavior

### Bug Detection
- Monitor designated channels for new messages
- Messages starting with "bug:" or containing specific keywords trigger bug creation
- OR: React with a specific emoji (e.g., :bug:) to mark as bug

### Status Updates via Reactions
When someone reacts to a bug message:
- :eyes: -> Status = investigating
- :ticket: -> Status = ticket_filed
- :white_check_mark: -> Status = fixed
- :no_entry_sign: -> Status = cannot_repro

### Environment Tagging
Use reactions or message parsing:
- :prod: / [prod] in message -> environment = prod
- :dev: / [dev] in message -> environment = dev
- :stg: / [stg] in message -> environment = stg
- Default: all

## Verification Plan

1. **Backend Tests**
   - Start server: `cd backend && npm run dev`
   - Test API: `curl http://localhost:3001/api/bugs`

2. **Slack Integration**
   - Create test Slack app at api.slack.com
   - Configure event subscriptions
   - Test in a private channel

3. **Frontend Tests**
   - Start dev server: `cd frontend && npm run dev`
   - Verify dashboard loads at http://localhost:5173
   - Test filtering and card display

4. **End-to-End**
   - Post a "bug: test issue" message in Slack
   - React with status emojis
   - Verify updates appear on dashboard

## Dependencies

### Backend
- express (web server)
- @slack/bolt (Slack SDK)
- better-sqlite3 (SQLite driver)
- cors (CORS middleware)
- dotenv (environment variables)

### Frontend
- react, react-dom
- vite (build tool)
- @tanstack/react-query (data fetching)
