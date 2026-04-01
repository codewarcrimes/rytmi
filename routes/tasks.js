const express = require('express');
const router = express.Router();
const db = require('../db');

function requireManager(req, res, next) {
  const pin = req.headers['x-manager-pin'];
  if (!pin || pin !== process.env.MANAGER_PIN) {
    return res.status(401).json({ error: 'Invalid PIN' });
  }
  next();
}

// GET /rytmi/api/tasks  (today's weekday by default; ?weekday=N to browse)
router.get('/tasks', (req, res) => {
  const weekday = req.query.weekday !== undefined
    ? Number(req.query.weekday)
    : new Date().getDay();
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    return res.status(400).json({ error: 'weekday must be 0–6' });
  }
  const tasks = db.prepare(`
    SELECT t.*,
      (SELECT completed_at FROM completion_log WHERE task_id = t.id ORDER BY completed_at DESC LIMIT 1) as last_completed_at,
      (SELECT employee_number FROM completion_log WHERE task_id = t.id ORDER BY completed_at DESC LIMIT 1) as last_completed_by
    FROM tasks t
    WHERE t.weekday = ?
    ORDER BY t.shift ASC, t.id ASC
  `).all(weekday);
  res.json(tasks);
});

// POST /rytmi/api/tasks
router.post('/tasks', requireManager, (req, res) => {
  const { name, shift, weekday, interval_hours } = req.body;
  if (!name || !name.trim() || ![1, 2, 3].includes(Number(shift))) {
    return res.status(400).json({ error: 'Invalid task data' });
  }
  const day = Number(weekday);
  if (!Number.isInteger(day) || day < 0 || day > 6) {
    return res.status(400).json({ error: 'weekday must be 0–6' });
  }
  const ivh = interval_hours ? Number(interval_hours) : null;
  const result = db.prepare('INSERT INTO tasks (name, shift, weekday, interval_hours) VALUES (?, ?, ?, ?)').run(name.trim(), Number(shift), day, ivh);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(task);
});

// GET /rytmi/api/tasks/all  (manager: every task for every day)
router.get('/tasks/all', requireManager, (req, res) => {
  const tasks = db.prepare(`
    SELECT t.*,
      (SELECT completed_at FROM completion_log WHERE task_id = t.id ORDER BY completed_at DESC LIMIT 1) as last_completed_at,
      (SELECT employee_number FROM completion_log WHERE task_id = t.id ORDER BY completed_at DESC LIMIT 1) as last_completed_by
    FROM tasks t
    ORDER BY t.weekday ASC, t.shift ASC, t.id ASC
  `).all();
  res.json(tasks);
});

// PUT /rytmi/api/tasks/:id  (edit name/shift)
router.put('/tasks/:id', requireManager, (req, res) => {
  const { name, shift, interval_hours } = req.body;
  if (!name || !name.trim() || ![1, 2, 3].includes(Number(shift))) {
    return res.status(400).json({ error: 'Invalid task data' });
  }
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const ivh = interval_hours ? Number(interval_hours) : null;
  db.prepare('UPDATE tasks SET name = ?, shift = ?, interval_hours = ? WHERE id = ?').run(name.trim(), Number(shift), ivh, req.params.id);
  res.json({ ...task, name: name.trim(), shift: Number(shift), interval_hours: ivh });
});

// DELETE /rytmi/api/tasks/:id
router.delete('/tasks/:id', requireManager, (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// PUT /rytmi/api/tasks/:id/complete
router.put('/tasks/:id/complete', (req, res) => {
  const { employee_number } = req.body;
  const empNum = Number(employee_number);
  if (!employee_number || !Number.isInteger(empNum) || empNum < 1) {
    return res.status(400).json({ error: 'Employee number must be a positive integer' });
  }
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const now = new Date();

  if (task.interval_hours) {
    const lastLog = db.prepare(
      'SELECT completed_at FROM completion_log WHERE task_id = ? ORDER BY completed_at DESC LIMIT 1'
    ).get(task.id);
    if (lastLog) {
      const hoursSince = (Date.now() - new Date(lastLog.completed_at).getTime()) / 3600000;
      if (hoursSince < task.interval_hours) {
        return res.status(409).json({ error: 'Not due yet' });
      }
    }
    db.prepare(
      'INSERT INTO completion_log (task_id, task_name, employee_number, completed_at, log_date) VALUES (?, ?, ?, ?, ?)'
    ).run(task.id, task.name, String(employee_number), now.toISOString(), now.toISOString().slice(0, 10));
    return res.json({ ...task, last_completed_at: now.toISOString(), last_completed_by: String(employee_number) });
  }

  if (task.done) return res.status(409).json({ error: 'Already completed' });

  db.prepare('UPDATE tasks SET done = 1, done_by = ? WHERE id = ?').run(String(employee_number), req.params.id);
  db.prepare(
    'INSERT INTO completion_log (task_id, task_name, employee_number, completed_at, log_date) VALUES (?, ?, ?, ?, ?)'
  ).run(task.id, task.name, String(employee_number), now.toISOString(), now.toISOString().slice(0, 10));
  res.json({ ...task, done: 1, done_by: String(employee_number) });
});

// GET /rytmi/api/history
router.get('/history', requireManager, (req, res) => {
  const logs = db.prepare(
    'SELECT * FROM completion_log ORDER BY log_date DESC, completed_at DESC'
  ).all();
  const taskRows = db.prepare('SELECT id, name, shift, weekday, interval_hours FROM tasks').all();
  const tasksByWeekday = {};
  for (const t of taskRows) {
    if (!tasksByWeekday[t.weekday]) tasksByWeekday[t.weekday] = [];
    tasksByWeekday[t.weekday].push(t);
  }
  res.json({ logs, tasksByWeekday });
});

// POST /rytmi/api/auth/verify
router.post('/auth/verify', (req, res) => {
  const { pin } = req.body;
  if (pin === process.env.MANAGER_PIN) {
    res.json({ ok: true });
  } else {
    res.status(401).json({ error: 'Invalid PIN' });
  }
});

module.exports = router;
