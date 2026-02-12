import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from project root
dotenv.config({ path: join(__dirname, '../../.env') });

export const config = {
  // Slack credentials
  slack: {
    botToken: process.env.SLACK_BOT_TOKEN,
    signingSecret: process.env.SLACK_SIGNING_SECRET,
    appToken: process.env.SLACK_APP_TOKEN,
  },

  // Server settings
  server: {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },

  // CORS settings
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  // Monitored channels
  monitoredChannels: (process.env.MONITORED_CHANNELS || '')
    .split(',')
    .map(c => c.trim())
    .filter(Boolean),

  // Database path
  dbPath: join(__dirname, '../data/triage.db'),
};

// Status emoji mapping
export const STATUS_EMOJI = {
  eyes: 'investigating',
  ticket: 'ticket_filed',
  white_check_mark: 'fixed',
  no_entry_sign: 'cannot_repro',
};

// Reverse mapping for display
export const STATUS_TO_EMOJI = {
  investigating: ':eyes:',
  ticket_filed: ':ticket:',
  fixed: ':white_check_mark:',
  cannot_repro: ':no_entry_sign:',
};

// Environment patterns
export const ENV_PATTERNS = {
  prod: /\[prod\]|:prod:/i,
  dev: /\[dev\]|:dev:/i,
  stg: /\[stg\]|:stg:/i,
};

// Bug detection patterns
export const BUG_PATTERNS = [
  /^bug:/i,
  /^🐛/,
];
