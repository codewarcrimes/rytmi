import { useState, useEffect } from 'react';

export default function NumpadPopup({ mode, onSubmit, onClose, error }) {
  const [value, setValue] = useState('');
  const isPin = mode === 'pin';

  // Clear local input when external error arrives (wrong pin/number)
  useEffect(() => {
    if (error) setValue('');
  }, [error]);

  function handleDigit(d) {
    if (value.length < 8) setValue((v) => v + d);
  }

  function handleBackspace() {
    setValue((v) => v.slice(0, -1));
  }

  function handleSubmit() {
    if (value.length === 0) return;
    onSubmit(value);
  }

  function handleKeyDown(e) {
    if (e.key >= '0' && e.key <= '9') handleDigit(e.key);
    else if (e.key === 'Backspace') handleBackspace();
    else if (e.key === 'Enter') handleSubmit();
    else if (e.key === 'Escape') onClose();
  }

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const display = isPin ? '●'.repeat(value.length) : value;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="numpad-card" onClick={(e) => e.stopPropagation()}>
        <h2>{isPin ? 'Manager PIN' : 'Sama numero kuin kassalle kirjautuessa'}</h2>

        <div className={`numpad-display ${error ? 'has-error' : ''}`}>
          {display || <span className="numpad-placeholder">—</span>}
        </div>

        <div className="numpad-error">{error || ''}</div>

        <div className="numpad-grid">
          {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => (
            <button key={n} onClick={() => handleDigit(String(n))}>
              {n}
            </button>
          ))}
          <button className="numpad-backspace" onClick={handleBackspace}>⌫</button>
          <button onClick={() => handleDigit('0')}>0</button>
          <button className="numpad-submit" onClick={handleSubmit}>✓</button>
        </div>

        <button className="numpad-cancel" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
