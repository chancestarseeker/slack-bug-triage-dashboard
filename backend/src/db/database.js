import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let db = null;
let SQL = null;

// Ensure data directory exists
function ensureDataDir() {
  const dataDir = dirname(config.dbPath);
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
}

// Save database to file
function saveDb() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    writeFileSync(config.dbPath, buffer);
  }
}

export async function getDb() {
  if (!db) {
    SQL = await initSqlJs();
    ensureDataDir();

    if (existsSync(config.dbPath)) {
      const fileBuffer = readFileSync(config.dbPath);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }

    initializeSchema();
    saveDb();
  }
  return db;
}

function initializeSchema() {
  // Create the bugs table
  db.run(`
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
    )
  `);

  // Create indexes
  try { db.run('CREATE INDEX IF NOT EXISTS idx_bugs_status ON bugs(status)'); } catch (e) {}
  try { db.run('CREATE INDEX IF NOT EXISTS idx_bugs_priority ON bugs(priority)'); } catch (e) {}
  try { db.run('CREATE INDEX IF NOT EXISTS idx_bugs_channel ON bugs(slack_channel_id)'); } catch (e) {}
  try { db.run('CREATE INDEX IF NOT EXISTS idx_bugs_message_ts ON bugs(slack_message_ts)'); } catch (e) {}
}

// Helper to run a query and return results as array of objects
function runQuery(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row);
  }
  stmt.free();
  return results;
}

// Helper to run a single query and return one row
function runQueryOne(sql, params = []) {
  const results = runQuery(sql, params);
  return results.length > 0 ? results[0] : null;
}

// Helper to execute a statement (INSERT, UPDATE, DELETE)
function execute(sql, params = []) {
  db.run(sql, params);
  const lastIdResult = db.exec("SELECT last_insert_rowid() as id");
  const lastId = lastIdResult[0]?.values[0][0] || null;
  const changes = db.getRowsModified();
  saveDb();
  return {
    lastInsertRowid: lastId,
    changes: changes
  };
}

// Bug CRUD operations
export const bugQueries = {
  // Create a new bug
  create: async (bug) => {
    await getDb();
    const result = execute(
      `INSERT INTO bugs (slack_message_ts, slack_channel_id, title, description, reporter_id, reporter_name, status, priority, environment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [bug.slack_message_ts, bug.slack_channel_id, bug.title, bug.description, bug.reporter_id, bug.reporter_name, bug.status, bug.priority, bug.environment]
    );
    return result.lastInsertRowid;
  },

  // Get all bugs with optional filters
  getAll: async (filters = {}) => {
    await getDb();
    let query = 'SELECT * FROM bugs WHERE 1=1';
    const params = [];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters.priority) {
      query += ' AND priority = ?';
      params.push(filters.priority);
    }
    if (filters.environment) {
      query += ' AND environment = ?';
      params.push(filters.environment);
    }
    if (filters.channel_id) {
      query += ' AND slack_channel_id = ?';
      params.push(filters.channel_id);
    }

    query += ' ORDER BY created_at DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    return runQuery(query, params);
  },

  // Get bug by ID
  getById: async (id) => {
    await getDb();
    return runQueryOne('SELECT * FROM bugs WHERE id = ?', [id]);
  },

  // Get bug by Slack message timestamp
  getByMessageTs: async (messageTs) => {
    await getDb();
    return runQueryOne('SELECT * FROM bugs WHERE slack_message_ts = ?', [messageTs]);
  },

  // Update bug
  update: async (id, updates) => {
    await getDb();
    const allowedFields = ['status', 'priority', 'environment', 'ticket_url', 'title', 'description'];
    const fields = Object.keys(updates).filter(k => allowedFields.includes(k));

    if (fields.length === 0) return null;

    const setClause = fields.map(f => `${f} = ?`).join(', ');
    const params = fields.map(f => updates[f]);
    params.push(id);

    execute(`UPDATE bugs SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, params);
    return bugQueries.getById(id);
  },

  // Update by message timestamp
  updateByMessageTs: async (messageTs, updates) => {
    const bug = await bugQueries.getByMessageTs(messageTs);
    if (!bug) return null;
    return bugQueries.update(bug.id, updates);
  },

  // Get statistics
  getStats: async () => {
    await getDb();

    const statusCounts = runQuery('SELECT status, COUNT(*) as count FROM bugs GROUP BY status');
    const priorityCounts = runQuery('SELECT priority, COUNT(*) as count FROM bugs GROUP BY priority');
    const environmentCounts = runQuery('SELECT environment, COUNT(*) as count FROM bugs GROUP BY environment');
    const totalBugs = runQueryOne('SELECT COUNT(*) as count FROM bugs');
    const recentBugs = runQueryOne("SELECT COUNT(*) as count FROM bugs WHERE created_at > datetime('now', '-24 hours')");

    return {
      total: totalBugs?.count || 0,
      recentCount: recentBugs?.count || 0,
      byStatus: Object.fromEntries(statusCounts.map(r => [r.status, r.count])),
      byPriority: Object.fromEntries(priorityCounts.map(r => [r.priority, r.count])),
      byEnvironment: Object.fromEntries(environmentCounts.map(r => [r.environment, r.count])),
    };
  },

  // Delete bug
  delete: async (id) => {
    await getDb();
    const result = execute('DELETE FROM bugs WHERE id = ?', [id]);
    return result.changes > 0;
  },
};

export function closeDb() {
  if (db) {
    saveDb();
    db.close();
    db = null;
  }
}
