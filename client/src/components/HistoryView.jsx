const BADGE_CLASS = { 1: 'badge-low', 2: 'badge-med', 3: 'badge-high' };
const BADGE_LABEL = { 1: 'Aamu', 2: 'Väli', 3: 'Ilta' };

function formatDate(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('fi-FI', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(isoStr) {
  return new Date(isoStr).toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' });
}

export default function HistoryView({ history }) {
  const { logs = [], tasksByWeekday = {} } = history || {};

  if (logs.length === 0) {
    return <div className="empty-board">Ei historiatietoja.</div>;
  }

  // Group logs by date, preserving DESC order
  const groups = [];
  const seen = {};
  for (const entry of logs) {
    if (!seen[entry.log_date]) {
      seen[entry.log_date] = [];
      groups.push({ date: entry.log_date, entries: seen[entry.log_date] });
    }
    seen[entry.log_date].push(entry);
  }

  return (
    <div className="history-view">
      {groups.map(({ date, entries }) => {
        const weekday = new Date(date + 'T12:00:00').getDay();
        const dayTasks = tasksByWeekday[weekday] || [];
        const completedIds = new Set(entries.map((e) => e.task_id).filter(Boolean));
        const incompleteTasks = dayTasks.filter((t) => !completedIds.has(t.id));
        const total = dayTasks.length;

        return (
          <section key={date} className="history-section">
            <div className="history-date-header">
              <h3>{formatDate(date)}</h3>
              <span className="history-count">
                {entries.length} / {total} tehtävää tehty
              </span>
            </div>
            <div className="history-entries">
              {entries.map((e) => (
                <div key={e.id} className="history-entry history-entry-done">
                  <div className="history-entry-left">
                    <span className="history-check">✓</span>
                    <span className="history-task-name">{e.task_name}</span>
                  </div>
                  <span className="history-meta">#{e.employee_number} · {formatTime(e.completed_at)}</span>
                </div>
              ))}
              {incompleteTasks.map((t) => (
                <div key={t.id} className="history-entry history-entry-incomplete">
                  <div className="history-entry-left">
                    <span className="history-check history-check-empty">○</span>
                    <span className={`shift-badge ${BADGE_CLASS[t.shift]}`}>{BADGE_LABEL[t.shift]}</span>
                    <span className="history-task-name">{t.name}</span>
                  </div>
                  <span className="history-meta">Tekemättä</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
