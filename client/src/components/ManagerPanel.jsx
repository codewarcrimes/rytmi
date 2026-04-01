import { useState } from 'react';

const DAY_NAMES = ['Sunnuntai', 'Maanantai', 'Tiistai', 'Keskiviikko', 'Torstai', 'Perjantai', 'Lauantai'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon–Sun

export default function ManagerPanel({ onAdd }) {
  const [name, setName] = useState('');
  const [shift, setPriority] = useState('2');
  const [weekday, setWeekday] = useState(String(new Date().getDay()));
  const [intervalHours, setIntervalHours] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), Number(shift), Number(weekday), intervalHours ? Number(intervalHours) : null);
    setName('');
    setIntervalHours('');
  }

  return (
    <form className="manager-panel" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Tehtävänkuvaus…"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={100}
        autoFocus
      />
      <select value={shift} onChange={(e) => setPriority(e.target.value)}>
        <option value="1">Aamu</option>
        <option value="2">Väli</option>
        <option value="3">Ilta</option>
      </select>
      <select value={weekday} onChange={(e) => setWeekday(e.target.value)}>
        {DAY_ORDER.map((i) => (
          <option key={i} value={i}>{DAY_NAMES[i]}</option>
        ))}
      </select>
      <select value={intervalHours} onChange={(e) => setIntervalHours(e.target.value)}>
        <option value="">Ei toistuva</option>
        <option value="1">⟳ 1h</option>
        <option value="2">⟳ 2h</option>
        <option value="3">⟳ 3h</option>
        <option value="4">⟳ 4h</option>
        <option value="6">⟳ 6h</option>
        <option value="8">⟳ 8h</option>
      </select>
      <button type="submit">Lisää</button>
    </form>
  );
}
