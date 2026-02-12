# Slack QA Triage System

A Slack Bot + Web Dashboard for QA bug triage with Kanban-style visual management.

## Features

- **Slack Integration**: Monitor channels for bug reports, track status via emoji reactions
- **Web Dashboard**: Visual Kanban board showing bugs by status (Investigating, Ticket Filed, Fixed, Cannot Repro)
- **Priority & Environment Tracking**: Color-coded cards by priority and environment badges
- **Real-time Updates**: Dashboard polls for changes automatically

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

## Quick Start

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

Copy the example environment file and fill in your Slack credentials:

```bash
cp .env.example .env
```

Edit `.env` with your Slack app credentials:

```env
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_SIGNING_SECRET=your-signing-secret
SLACK_APP_TOKEN=xapp-your-app-token  # Optional, for socket mode
MONITORED_CHANNELS=C01234567,C89012345  # Optional, monitor specific channels
```

### 3. Start the Application

**Development mode (two terminals):**

```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev
```

**Using Docker Compose:**

```bash
docker-compose -f docker-compose.triage.yml up
```

### 4. Access the Dashboard

- Dashboard: http://localhost:5173
- API: http://localhost:3001/api

## Slack App Setup

### Create a Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Click "Create New App" → "From scratch"
3. Name your app and select your workspace

### Configure Bot Permissions

Under **OAuth & Permissions**, add these Bot Token Scopes:

- `channels:history` - View messages in public channels
- `channels:read` - View basic channel information
- `chat:write` - Send messages
- `reactions:read` - View emoji reactions
- `reactions:write` - Add emoji reactions
- `users:read` - View user information

### Enable Events (HTTP Mode)

Under **Event Subscriptions**:

1. Enable Events
2. Set Request URL to: `https://your-server.com/slack/events`
3. Subscribe to bot events:
   - `message.channels`
   - `reaction_added`
   - `reaction_removed`

### Enable Socket Mode (Alternative)

1. Go to **Socket Mode** in your app settings
2. Enable Socket Mode
3. Generate an App-Level Token with `connections:write` scope
4. Use this token as `SLACK_APP_TOKEN`

### Enable Slash Commands

Under **Slash Commands**, create:

- `/triage-status` - Get triage status (optional: bug ID)
- `/triage-set-priority` - Set bug priority: `<bug_id> <low|medium|high|resolved>`
- `/triage-set-env` - Set environment: `<bug_id> <prod|dev|stg|all>`
- `/triage-link` - Link a ticket: `<bug_id> <ticket_url>`

### Install to Workspace

1. Go to **Install App**
2. Install to your workspace
3. Copy the Bot User OAuth Token to your `.env`

## Usage

### Creating Bugs

Post a message starting with `bug:` in a monitored channel:

```
bug: Login button not working on mobile
```

Or with environment tag:

```
bug: [prod] API timeout on checkout flow
```

The bot will react with :eyes: to acknowledge.

### Updating Status via Reactions

React to a bug message to update its status:

| Emoji | Status |
|-------|--------|
| :eyes: | Investigating |
| :ticket: | Ticket Filed |
| :white_check_mark: | Fixed |
| :no_entry_sign: | Cannot Reproduce |

### Dashboard Features

- **Kanban View**: Bugs organized by status columns
- **Card Colors**: Border color indicates priority
  - Teal: Low
  - Yellow: Medium
  - Gray: High
  - Green: Resolved
- **Environment Badges**: Red (prod), Blue (dev), Purple (stg), Orange (all)
- **Filtering**: Filter by priority or environment
- **Inline Editing**: Click a card to expand and change status/priority

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bugs` | List all bugs (with optional filters) |
| GET | `/api/bugs/:id` | Get single bug |
| POST | `/api/bugs` | Create bug manually |
| PATCH | `/api/bugs/:id` | Update bug |
| DELETE | `/api/bugs/:id` | Delete bug |
| GET | `/api/stats` | Dashboard statistics |

### Query Parameters for `/api/bugs`

- `status` - Filter by status
- `priority` - Filter by priority
- `environment` - Filter by environment
- `limit` - Limit results

## Development

### Project Structure

```
/workspace/
├── backend/
│   ├── src/
│   │   ├── index.js           # Express server entry
│   │   ├── config.js          # Environment config
│   │   ├── db/
│   │   │   ├── schema.sql     # SQLite schema
│   │   │   └── database.js    # DB queries
│   │   ├── slack/
│   │   │   ├── bot.js         # Slack app setup
│   │   │   ├── events.js      # Event handlers
│   │   │   └── commands.js    # Slash commands
│   │   └── api/
│   │       └── routes.js      # REST API
│   └── data/
│       └── triage.db          # SQLite database
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── TriageBoard.jsx
│   │   │   ├── BugCard.jsx
│   │   │   ├── StatusColumn.jsx
│   │   │   └── Header.jsx
│   │   ├── hooks/
│   │   │   └── useTriageData.js
│   │   └── styles/
│   │       └── main.css
│   └── public/
│       └── index.html
└── docker-compose.yml
```

### Testing the API

```bash
# Create a test bug
curl -X POST http://localhost:3001/api/bugs \
  -H "Content-Type: application/json" \
  -d '{"title": "Test bug", "reporter_name": "Developer", "environment": "dev"}'

# List all bugs
curl http://localhost:3001/api/bugs

# Get stats
curl http://localhost:3001/api/stats

# Update a bug
curl -X PATCH http://localhost:3001/api/bugs/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "ticket_filed", "priority": "high"}'
```

## License

MIT
