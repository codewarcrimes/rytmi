require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(process.env.DB_PATH || path.join(__dirname, 'rytmi.db'));

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    shift    INTEGER NOT NULL CHECK(shift IN (1, 2, 3)),
    weekday INTEGER NOT NULL DEFAULT 1 CHECK(weekday BETWEEN 0 AND 6),
    done           INTEGER NOT NULL DEFAULT 0,
    done_by        TEXT,
    interval_hours INTEGER
  );

  CREATE TABLE IF NOT EXISTS completion_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER,
    task_name TEXT,
    employee_number TEXT,
    completed_at TEXT,
    log_date TEXT
  );
`);

// Migrate existing DBs that predate the weekday column
try {
  db.exec('ALTER TABLE tasks ADD COLUMN weekday INTEGER NOT NULL DEFAULT 1 CHECK(weekday BETWEEN 0 AND 6)');
} catch (_) {}

// Migrate: rename priority to shift
try {
  db.exec('ALTER TABLE tasks RENAME COLUMN priority TO shift');
} catch (_) {}

// Migrate: add interval_hours column
try {
  db.exec('ALTER TABLE tasks ADD COLUMN interval_hours INTEGER');
} catch (_) {}

module.exports = db;
