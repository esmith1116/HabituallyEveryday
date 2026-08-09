import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';
import HabitList from './HabitList.jsx';
import HabitForm from './HabitForm.jsx';
import Page from './Page.jsx';

function Dashboard() {
  const { user } = useAuth();
  const [habits, setHabits] = useState([]);

  const loadHabits = useCallback(() => {
    api
      .getHabits()
      .then(setHabits)
      .catch(() => setHabits([]));
  }, []);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  return (
    <Page title="Dashboard">
      <h1>Dashboard</h1>
      <p className="muted">Logged in as {user?.email}</p>

      <div className="section">
        <h2>Add a habit</h2>
        <HabitForm onCreated={loadHabits} />
      </div>

      <div className="section">
        <h2>Your habits</h2>
        <HabitList habits={habits} onChange={loadHabits} />
      </div>
    </Page>
  );
}

export default Dashboard;
