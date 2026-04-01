# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Rytmi** is a weekly shift task board served at the `/rytmi` path. Tasks are assigned to specific weekdays and shifts (Aamu/Väli/Ilta). The worker board shows today's tasks, filterable by shift. Tasks have a name and shift badge. Workers mark tasks done via a numpad popup (entering their employee number). A manager PIN unlocks a separate manager interface. Tasks auto-reset at midnight; completions are logged to history immediately when marked done.

Interval tasks (`interval_hours` set) are recurring — they can be marked done multiple times per day and become completable again once the interval has elapsed since last completion.

## Tech Stack

- **Frontend:** React + Vite (served from `/rytmi`)
- **Backend:** Node.js + Express
- **Database:** SQLite via `better-sqlite3` (^12.8.0 — required for Node 25 compatibility)
- **Build:** Vite builds to `client/dist/`, Express serves it statically
- **Deployment:** Docker + Docker Compose on Raspberry Pi
- **UI language:** Finnish throughout (weekdays Mon–Sun, labels, buttons)

## Commands

```bash
# Install all dependencies (root + client)
npm install && cd client && npm install

# Development — starts Express (nodemon) + Vite concurrently
npm run dev

# Build frontend for production
npm run build

# Start production server (serves built frontend + API)
npm start

# Deploy to Pi (rsync + docker compose up -d --build)
./deploy.sh

# Daily backup of SQLite volume (run via cron at 3 AM on Pi)
/var/www/rytmi/backup.sh
```

## Architecture

```
rytmi/
├── server.js           # Express entry point
├── db.js               # better-sqlite3 setup + schema migration
├── scheduler.js        # midnight cron; exports runDailyReset()
├── Dockerfile          # multi-stage: builds frontend, runs server
├── docker-compose.yml  # port 3000, rytmi_rytmi-data volume, env vars
├── deploy.sh           # rsync to Pi + docker compose up -d --build
├── backup.sh           # copies DB from Docker volume to /var/backups/rytmi/
├── routes/
│   └── tasks.js        # all API routes
└── client/             # Vite React app
    ├── vite.config.js  # base: '/rytmi/', proxy to Express in dev
    └── src/
        ├── App.jsx                      # all state + data fetching
        └── components/
            ├── TaskBoard.jsx            # worker view (today only)
            ├── TaskItem.jsx             # shared card; omits completion UI when onComplete absent
            ├── NumpadPopup.jsx          # numpad for employee number or PIN
            ├── ManagerPanel.jsx         # add-task form (tasks tab only)
            ├── ManagerWeekView.jsx      # all 7 days, manage tasks only
            └── HistoryView.jsx          # completion log grouped by date
```

## Views

**Worker (unauthenticated):** `TaskBoard` — today's tasks, sorted shift ASC (Aamu first, Ilta last) with completed tasks pushed to the bottom. Shows a done/total counter (e.g. "2/5 tehtävää"). Shift filter buttons (Kaikki / Aamu / Väli / Ilta) above the list. "Merkitse tehdyksi" button opens numpad; completing a task fires a confetti effect (`canvas-confetti`). Filter resets when navigating days.

**Manager (PIN authenticated):** Two tabs ("Tehtävät" / "Historia"):
- **Tehtävät tab:** `ManagerWeekView` — all 7 days grouped Mon–Sun, sorted shift ASC within each day. Shows add-task form (`ManagerPanel`), edit buttons (inline name + shift + interval), and delete buttons. Completion status intentionally hidden.
- **Historia tab:** `HistoryView` — grouped by `log_date` DESC. Each day shows an x/n counter, completed tasks (employee number + time), and incomplete tasks (current tasks for that weekday not in the log, shown dimmed). Fetched fresh on each tab switch.

## API Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/rytmi/api/tasks` | — | Today's tasks (filtered by `weekday`); includes `last_completed_at` and `last_completed_by` |
| GET | `/rytmi/api/tasks/all` | manager | All tasks all days |
| POST | `/rytmi/api/tasks` | manager | Add task (`name`, `shift`, `weekday`, `interval_hours`) |
| DELETE | `/rytmi/api/tasks/:id` | manager | Remove task |
| PUT | `/rytmi/api/tasks/:id` | manager | Edit task (`name`, `shift`, `interval_hours`) |
| PUT | `/rytmi/api/tasks/:id/complete` | — | Mark done (`employee_number`); for interval tasks skips done=1, just logs |
| GET | `/rytmi/api/history` | manager | Completion log + current tasks by weekday |
| POST | `/rytmi/api/auth/verify` | — | Verify manager PIN |
| POST | `/rytmi/api/debug/simulate-reset` | manager | Trigger daily reset immediately |

Manager auth is `x-manager-pin` request header, checked against `MANAGER_PIN` env var.

## Key Design Decisions

- Tasks have a `weekday` column (0=Sun … 6=Sat). Workers see only today's; managers see all.
- Tasks have a `shift` column (1=Aamu, 2=Väli, 3=Ilta). Sorted ASC so Aamu appears first.
- **Interval tasks:** `interval_hours` set (non-null) means the task repeats every N hours. The complete endpoint skips `done=1` and just logs to `completion_log`. Due status is computed client-side from `last_completed_at` (returned via correlated subquery on GET). The `done` boolean is unused for interval tasks.
- The midnight reset (`runDailyReset` in `scheduler.js`) only clears `done`/`done_by` for the weekday that just ended (yesterday); interval tasks are unaffected (their state comes from `completion_log`).
- `/history` returns `{ logs, tasksByWeekday }` — `tasksByWeekday` maps weekday (0–6) to current tasks, used by `HistoryView` to show incomplete tasks alongside completed ones.
- `db.js` runs schema migrations in `try/catch` blocks: weekday column, priority→shift rename, interval_hours column.
- `TaskItem` derives whether to show completion UI from the presence of the `onComplete` prop. For interval tasks, shows "Merkitse tehdyksi" when due, or "✓ #emp — X min" when not yet due.
- `TaskBoard` sorts and counts using `effectivelyDone()` — for interval tasks this checks elapsed time vs interval, not the `done` flag.
- Worker view has shift filter buttons (Kaikki/Aamu/Väli/Ilta); filtering is client-side.
- Manager PIN is kept in React state (memory only) after login; cleared on lock.
- History is fetched fresh on every tab switch (no stale cache).
- Debug button ("Simulate day change") is visible only in manager mode, styled with a dashed amber border.
- Weekday display order is Mon–Sun (`DAY_ORDER = [1,2,3,4,5,6,0]`) in both `ManagerWeekView` and the `ManagerPanel` dropdown.
- Date header uses `fi-FI` locale.
- Confetti (`canvas-confetti`) fires on successful task completion in `App.jsx`.
- SQLite DB path is configured via `DB_PATH` env var (defaults to `./rytmi.db`); in Docker it points to `/data/rytmi.db` in the named volume.

## Database Schema

```sql
CREATE TABLE tasks (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT    NOT NULL,
  shift          INTEGER NOT NULL CHECK(shift IN (1, 2, 3)),  -- 1=Aamu, 2=Väli, 3=Ilta
  weekday        INTEGER NOT NULL DEFAULT 1 CHECK(weekday BETWEEN 0 AND 6),
  done           INTEGER NOT NULL DEFAULT 0,
  done_by        TEXT,           -- employee number (normal tasks only)
  interval_hours INTEGER         -- null = one-per-day; N = repeats every N hours
);

CREATE TABLE completion_log (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id         INTEGER,
  task_name       TEXT,
  employee_number TEXT,
  completed_at    TEXT,  -- ISO datetime
  log_date        TEXT   -- YYYY-MM-DD of the shift
);
```

## Shift Badge Colors

- Shift 1 (Aamu) → amber (`#f59e0b`)
- Shift 2 (Väli) → blue (`#3b82f6`)
- Shift 3 (Ilta) → violet (`#7c3aed`)

## Docker & Deployment

- **Dockerfile:** multi-stage — stage 1 builds the Vite frontend, stage 2 runs the Express server (no `client/node_modules` in final image)
- **docker-compose.yml:** maps port 3000, mounts `rytmi_rytmi-data` volume at `/data`, sets `DB_PATH=/data/rytmi.db`
- **deploy.sh:** rsyncs project files to Pi (`peihanus@100.118.17.21:/var/www/rytmi`), then runs `docker compose up -d --build`
- **backup.sh:** copies DB from `rytmi_rytmi-data` volume to `/var/backups/rytmi/` with timestamp; keeps 30 days. Run via cron: `0 3 * * * /var/www/rytmi/backup.sh >> /var/log/rytmi-backup.log 2>&1`

## Environment Variables

```
PORT=3000          # Express port (default 3000)
MANAGER_PIN=1234   # PIN to unlock manager actions
DB_PATH=           # SQLite file path (default: ./rytmi.db; Docker: /data/rytmi.db)
```
