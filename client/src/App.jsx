import { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import TaskBoard from './components/TaskBoard';
import ManagerWeekView from './components/ManagerWeekView';
import HistoryView from './components/HistoryView';
import NumpadPopup from './components/NumpadPopup';
import ManagerPanel from './components/ManagerPanel';

const API = import.meta.env.BASE_URL + 'api';

const DAY_NAMES = ['Sunnuntai', 'Maanantai', 'Tiistai', 'Keskiviikko', 'Torstai', 'Perjantai', 'Lauantai'];

function todayLabel() {
  return new Date().toLocaleDateString('fi-FI', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function todayWeekday() {
  return new Date().getDay();
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewDay, setViewDay] = useState(todayWeekday());
  const [isManager, setIsManager] = useState(false);
  const [managerPin, setManagerPin] = useState('');
  const [managerTab, setManagerTab] = useState('tasks'); // 'tasks' | 'history'
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  // popup: null | { type: 'pin' } | { type: 'complete', taskId: number }
  const [shiftFilter, setShiftFilter] = useState(null); // null = all, 1/2/3 = shift
  const [popup, setPopup] = useState(null);
  const [popupError, setPopupError] = useState('');

  useEffect(() => {
    loadTasks(viewDay);
  }, []);

  async function loadTasks(day) {
    try {
      const res = await fetch(`${API}/tasks?weekday=${day}`);
      setTasks(await res.json());
    } finally {
      setLoading(false);
    }
  }

  function navigateDay(delta) {
    const next = (viewDay + delta + 7) % 7;
    setViewDay(next);
    setShiftFilter(null);
    setLoading(true);
    loadTasks(next);
  }

  async function loadAllTasks(pin) {
    try {
      const res = await fetch(`${API}/tasks/all`, {
        headers: { 'x-manager-pin': pin },
      });
      setTasks(await res.json());
    } finally {
      setLoading(false);
    }
  }

  function openPopup(config) {
    setPopupError('');
    setPopup(config);
  }

  function closePopup() {
    setPopup(null);
    setPopupError('');
  }

  async function handleNumpadSubmit(value) {
    if (popup.type === 'pin') {
      const res = await fetch(`${API}/auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: value }),
      });
      if (res.ok) {
        setManagerPin(value);
        setIsManager(true);
        closePopup();
        setLoading(true);
        loadAllTasks(value);
      } else {
        setPopupError('Incorrect PIN');
      }
    } else {
      const res = await fetch(`${API}/tasks/${popup.taskId}/complete`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employee_number: value }),
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((ts) => ts.map((t) => (t.id === updated.id ? updated : t)));
        closePopup();
        confetti({ particleCount: 60, spread: 55, origin: { y: 0.6 }, scalar: 0.8 });
      } else {
        const data = await res.json();
        setPopupError(data.error || 'Error');
      }
    }
  }

  async function handleAddTask(name, shift, weekday, intervalHours) {
    const res = await fetch(`${API}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-manager-pin': managerPin,
      },
      body: JSON.stringify({ name, shift, weekday, interval_hours: intervalHours || null }),
    });
    if (res.ok) {
      const task = await res.json();
      // Manager view shows all days; worker board shows only today
      if (isManager || task.weekday === new Date().getDay()) {
        setTasks((ts) => [...ts, task]);
      }
    }
  }

  async function handleEditTask(id, name, shift, intervalHours) {
    const res = await fetch(`${API}/tasks/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-manager-pin': managerPin,
      },
      body: JSON.stringify({ name, shift, interval_hours: intervalHours || null }),
    });
    if (res.ok) {
      const updated = await res.json();
      setTasks((ts) => ts.map((t) => (t.id === updated.id ? updated : t)));
    }
  }

  async function handleDeleteTask(id) {
    const res = await fetch(`${API}/tasks/${id}`, {
      method: 'DELETE',
      headers: { 'x-manager-pin': managerPin },
    });
    if (res.ok || res.status === 204) {
      setTasks((ts) => ts.filter((t) => t.id !== id));
    }
  }

  async function switchToHistory(pin) {
    setManagerTab('history');
    setHistoryLoading(true);
    const res = await fetch(`${API}/history`, {
      headers: { 'x-manager-pin': pin || managerPin },
    });
    const data = await res.json();
  setHistory(data);
    setHistoryLoading(false);
  }

  function handleLock() {
    const today = todayWeekday();
    setIsManager(false);
    setManagerPin('');
    setManagerTab('tasks');
    setHistory([]);
    setViewDay(today);
    setLoading(true);
    loadTasks(today);
  }

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <span className="app-title">Rytmi</span>
          <span className="app-date">{todayLabel()}</span>
        </div>
        {isManager ? (
          <button className="lock-btn" onClick={handleLock}>
            🔒 Lukitse
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {import.meta.env.BASE_URL === '/friends/' && (
              <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                manager pin on "1234"
              </span>
            )}
            <button className="manager-btn" onClick={() => openPopup({ type: 'pin' })}>
              Manager
            </button>
          </div>
        )}
      </header>

      {isManager && (
        <div className="manager-tabs">
          <button
            className={`tab-btn${managerTab === 'tasks' ? ' tab-active' : ''}`}
            onClick={() => setManagerTab('tasks')}
          >
            Tehtävät
          </button>
          <button
            className={`tab-btn${managerTab === 'history' ? ' tab-active' : ''}`}
            onClick={() => switchToHistory()}
          >
            Historia
          </button>
        </div>
      )}

      {isManager && managerTab === 'tasks' && <ManagerPanel onAdd={handleAddTask} />}

      {loading ? (
        <div className="empty-board">Loading…</div>
      ) : isManager && managerTab === 'history' ? (
        historyLoading ? (
          <div className="empty-board">Loading…</div>
        ) : (
          <HistoryView history={history} />
        )
      ) : isManager ? (
        <ManagerWeekView
          tasks={tasks}
          onDelete={handleDeleteTask}
          onEdit={handleEditTask}
        />
      ) : (
        <>
          <div className="day-nav">
            <button className="day-nav-arrow" onClick={() => navigateDay(-1)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span className="day-nav-label">
              {DAY_NAMES[viewDay]}
              {viewDay === todayWeekday() && <span className="day-nav-today">tänään</span>}
            </span>
            <button className="day-nav-arrow" onClick={() => navigateDay(1)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
          <div className="shift-filters">
            {[null, 1, 2, 3].map((s) => (
              <button
                key={s ?? 'all'}
                className={`shift-filter-btn${shiftFilter === s ? ' shift-filter-active' : ''} ${s ? `shift-filter-${s}` : ''}`}
                onClick={() => setShiftFilter(s)}
              >
                {s === null ? 'Kaikki' : s === 1 ? 'Aamu' : s === 2 ? 'Väli' : 'Ilta'}
              </button>
            ))}
          </div>
          <TaskBoard
            tasks={shiftFilter ? tasks.filter((t) => t.shift === shiftFilter) : tasks}
            onComplete={viewDay === todayWeekday() ? (taskId) => openPopup({ type: 'complete', taskId }) : null}
            isManager={false}
            onDelete={handleDeleteTask}
          />
        </>
      )}

      {popup && (
        <NumpadPopup
          mode={popup.type}
          onSubmit={handleNumpadSubmit}
          onClose={closePopup}
          error={popupError}
        />
      )}
    </>
  );
}
