import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

function todayISODate() {
  return new Date().toISOString().slice(0, 10);
}

function HabitCard({ habit, onChange }) {
  const [doneToday, setDoneToday] = useState(false);
  const [marking, setMarking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleMarkDone() {
    setError('');
    setMarking(true);
    try {
      await api.createEntry(habit._id, { date: todayISODate(), completed: true });
      setDoneToday(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setMarking(false);
    }
  }

  async function handleDelete() {
    setError('');
    setDeleting(true);
    try {
      await api.deleteHabit(habit._id);
      onChange?.();
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  const busy = marking || deleting;

  return (
    <div className="habit-card">
      <div className="habit-card-info">
        <h3>{habit.name}</h3>
        {habit.frequency && <span className="frequency">{habit.frequency}</span>}
        {error && <p className="error-text">{error}</p>}
      </div>
      <div className="habit-card-actions">
        <button onClick={handleMarkDone} disabled={busy || doneToday}>
          {marking ? 'Marking…' : doneToday ? 'Done today' : 'Mark done today'}
        </button>
        <Link to={`/dashboard/habits/${habit._id}`}>View details</Link>
        <button onClick={handleDelete} disabled={busy}>
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  );
}

export default HabitCard;
