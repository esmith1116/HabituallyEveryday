import { useState } from 'react';
import { api } from '../api.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function HabitForm({ onCreated }) {
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [targetDays, setTargetDays] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function toggleDay(day) {
    setTargetDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createHabit({ name, frequency, targetDays });
      setName('');
      setFrequency('daily');
      setTargetDays([]);
      onCreated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-row">
        <div className="field">
          <label htmlFor="habit-form-name">Habit name</label>
          <input
            id="habit-form-name"
            type="text"
            placeholder="e.g. Drink water"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="habit-form-frequency">Frequency</label>
          <select id="habit-form-frequency" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="custom">Custom</option>
          </select>
        </div>
      </div>
      <div className="field">
        <span>Target days</span>
        <div className="day-picker">
          {DAYS.map((day) => (
            <label key={day}>
              <input type="checkbox" checked={targetDays.includes(day)} onChange={() => toggleDay(day)} />
              {day}
            </label>
          ))}
        </div>
      </div>
      <button type="submit" className="btn-primary" disabled={submitting}>
        {submitting ? 'Adding…' : 'Add habit'}
      </button>
      {error && <p className="error-text">{error}</p>}
    </form>
  );
}

export default HabitForm;
