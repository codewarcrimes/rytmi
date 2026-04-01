import TaskItem from './TaskItem';

const DAY_NAMES = ['Sunnuntai', 'Maanantai', 'Tiistai', 'Keskiviikko', 'Torstai', 'Perjantai', 'Lauantai'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon–Sun

export default function ManagerWeekView({ tasks, onDelete, onEdit }) {
  const today = new Date().getDay();

  const byDay = DAY_ORDER.map((i) => ({
    day: i,
    tasks: tasks.filter((t) => t.weekday === i),
  }));

  return (
    <div className="week-view">
      {byDay.map(({ day, tasks: dayTasks }) => (
        <section key={day} className={`day-section${day === today ? ' day-today' : ''}`}>
          <div className="day-header">
            <h3>{DAY_NAMES[day]}</h3>
            {day === today && <span className="today-badge">Tänään</span>}
            <span className="day-count">{dayTasks.length} tehtävää</span>
          </div>
          {dayTasks.length === 0 ? (
            <p className="day-empty">Ei tehtäviä</p>
          ) : (
            <div className="day-tasks">
              {dayTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  isManager
                  onDelete={onDelete}
                  onEdit={onEdit}
                />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
