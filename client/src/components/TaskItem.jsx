import { useState } from 'react';

const BADGE_CLASS = { 1: 'badge-low', 2: 'badge-med', 3: 'badge-high' };
const BADGE_LABEL = { 1: 'Aamu', 2: 'Väli', 3: 'Ilta' };

export default function TaskItem({ task, onComplete, isManager, onDelete, onEdit }) {
  const showStatus = !!onComplete;
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editIntervalHours, setEditIntervalHours] = useState('');

  function startEdit() {
    setEditName(task.name);
    setEditPriority(String(task.shift));
    setEditIntervalHours(task.interval_hours ? String(task.interval_hours) : '');
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editName.trim()) return;
    await onEdit(task.id, editName.trim(), Number(editPriority), editIntervalHours ? Number(editIntervalHours) : null);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="task-card task-editing">
        <form className="edit-form" onSubmit={saveEdit}>
          <input
            className="edit-name-input"
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            maxLength={100}
            autoFocus
          />
          <select
            className="edit-shift-select"
            value={editPriority}
            onChange={(e) => setEditPriority(e.target.value)}
          >
            <option value="1">Aamu</option>
            <option value="2">Väli</option>
            <option value="3">Ilta</option>
          </select>
          <select
            className="edit-shift-select"
            value={editIntervalHours}
            onChange={(e) => setEditIntervalHours(e.target.value)}
          >
            <option value="">Ei toistuva</option>
            <option value="1">⟳ 1h</option>
            <option value="2">⟳ 2h</option>
            <option value="3">⟳ 3h</option>
            <option value="4">⟳ 4h</option>
            <option value="6">⟳ 6h</option>
            <option value="8">⟳ 8h</option>
          </select>
          <div className="edit-actions">
            <button type="submit" className="edit-save-btn">Tallenna</button>
            <button type="button" className="edit-cancel-btn" onClick={cancelEdit}>Peruuta</button>
          </div>
        </form>
      </div>
    );
  }

  const intervalDue = task.interval_hours
    ? !task.last_completed_at || (Date.now() - new Date(task.last_completed_at).getTime()) >= task.interval_hours * 3600000
    : null;

  const minsUntilDue = intervalDue === false
    ? Math.ceil((task.interval_hours * 3600000 - (Date.now() - new Date(task.last_completed_at).getTime())) / 60000)
    : null;

  const effectivelyDone = task.interval_hours ? intervalDue === false : task.done;

  return (
    <div className={`task-card${showStatus && effectivelyDone ? ' task-done' : ''}`}>
      <div className="task-main">
        <span className={`shift-badge ${BADGE_CLASS[task.shift]}`}>
          {BADGE_LABEL[task.shift]}
        </span>
        {task.interval_hours && (
          <span className="interval-badge">⟳ {task.interval_hours}h</span>
        )}
        <span className="task-name">{task.name}</span>
      </div>

      <div className="task-actions">
        {showStatus && (
          task.interval_hours ? (
            intervalDue
              ? <button className="complete-btn" onClick={() => onComplete(task.id)}>Merkitse tehdyksi</button>
              : <span className="done-label">✓ #{task.last_completed_by} — {minsUntilDue} min</span>
          ) : (
            task.done
              ? <span className="done-label">✓ #{task.done_by}</span>
              : <button className="complete-btn" onClick={() => onComplete(task.id)}>Merkitse tehdyksi</button>
          )
        )}
        {isManager && (
          <>
            <button className="edit-btn" title="Muokkaa" onClick={startEdit}>✎</button>
            <button className="delete-btn" title="Poista" onClick={() => onDelete(task.id)}>✕</button>
          </>
        )}
      </div>
    </div>
  );
}
