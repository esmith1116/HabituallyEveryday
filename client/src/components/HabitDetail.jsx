import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';
import Page from './Page.jsx';

function isoDate(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function computeStreak(entries) {
  const completedDates = new Set(entries.filter((e) => e.completed).map((e) => isoDate(e.date)));

  const cursor = new Date();
  if (!completedDates.has(isoDate(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (completedDates.has(isoDate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function HabitDetail() {
  const { id } = useParams();
  const [habit, setHabit] = useState(null);
  const [entries, setEntries] = useState([]);
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyEntryId, setBusyEntryId] = useState(null);
  const [entryError, setEntryError] = useState('');

  const load = useCallback(() => {
    api.getHabit(id).then((h) => {
      setHabit(h);
      setName(h.name);
      setFrequency(h.frequency || 'daily');
    });
    api.getEntries(id).then(setEntries);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleUpdate(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const updated = await api.updateHabit(id, { name, frequency });
      setHabit(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleEntry(entry) {
    setEntryError('');
    setBusyEntryId(entry._id);
    try {
      await api.updateEntry(entry._id, { completed: !entry.completed });
      await load();
    } catch (err) {
      setEntryError(err.message);
    } finally {
      setBusyEntryId(null);
    }
  }

  async function removeEntry(entryId) {
    setEntryError('');
    setBusyEntryId(entryId);
    try {
      await api.deleteEntry(entryId);
      await load();
    } catch (err) {
      setEntryError(err.message);
      setBusyEntryId(null);
    }
  }

  if (!habit) {
    return (
      <Page title="Habit">
        <p className="muted">Loading habit…</p>
      </Page>
    );
  }

  const streak = computeStreak(entries);

  return (
    <Page title={habit.name}>
      <Link to="/dashboard">← Back to Dashboard</Link>
      <h1>{habit.name}</h1>

      <form onSubmit={handleUpdate}>
        <div className="form-row">
          <div className="field">
            <label htmlFor="habit-name">Name</label>
            <input id="habit-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="habit-frequency">Frequency</label>
            <select id="habit-frequency" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="custom">Custom</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        {error && <p className="error-text">{error}</p>}
      </form>

      <div className="section">
        <h2>Streak</h2>
        <p>
          {streak} day{streak === 1 ? '' : 's'}
        </p>
      </div>

      <div className="section">
        <h2>History</h2>
        {entryError && <p className="error-text">{entryError}</p>}
        {entries.length === 0 ? (
          <p className="empty-state">No check-ins yet — mark today done from the dashboard to start your streak.</p>
        ) : (
          <ul className="entry-list">
            {entries.map((entry) => {
              const isBusy = busyEntryId === entry._id;
              return (
                <li key={entry._id} className="entry-row">
                  <span>{isoDate(entry.date)}</span>
                  <span className="entry-actions">
                    <button onClick={() => toggleEntry(entry)} disabled={isBusy}>
                      {isBusy ? 'Saving…' : entry.completed ? 'Completed' : 'Not completed'}
                    </button>
                    <button onClick={() => removeEntry(entry._id)} disabled={isBusy}>
                      {isBusy ? 'Removing…' : 'Delete'}
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Page>
  );
}

export default HabitDetail;
