import TaskItem from './TaskItem';

export default function TaskBoard({ tasks, onComplete, isManager, onDelete }) {
  if (tasks.length === 0) {
    return <div className="empty-board">Ei tehtäviä tälle päivälle.</div>;
  }

  function effectivelyDone(t) {
    if (t.interval_hours) {
      if (!t.last_completed_at) return false;
      return (Date.now() - new Date(t.last_completed_at).getTime()) < t.interval_hours * 3600000;
    }
    return !!t.done;
  }

  const sorted = [...tasks].sort((a, b) => {
    const aDone = effectivelyDone(a);
    const bDone = effectivelyDone(b);
    if (aDone !== bDone) return aDone - bDone; // incomplete first
    return a.shift - b.shift; // then shift ASC (Aamu first)
  });

  const done = tasks.filter(effectivelyDone).length;

  return (
    <div className="task-board">
      <div className="board-counter">{done}/{tasks.length} tehtävää</div>
      {sorted.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onComplete={onComplete}
          isManager={isManager}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
