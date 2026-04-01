const cron = require('node-cron');
const db = require('./db');

function runDailyReset(weekday) {
  const result = db.prepare('UPDATE tasks SET done = 0, done_by = NULL WHERE weekday = ?').run(weekday);
  console.log(`[${new Date().toISOString()}] Daily reset complete. Reset ${result.changes} tasks.`);
  return result.changes;
}

// Runs every day at midnight — resets the weekday that just ended
cron.schedule('0 0 * * *', () => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  runDailyReset(yesterday.getDay());
});

module.exports = { runDailyReset };
