import HabitCard from './HabitCard.jsx';

function HabitList({ habits, onChange }) {
  if (habits.length === 0) {
    return <p className="empty-state">No habits yet — add one above to start tracking.</p>;
  }

  return (
    <div>
      {habits.map((habit) => (
        <HabitCard key={habit._id} habit={habit} onChange={onChange} />
      ))}
    </div>
  );
}

export default HabitList;
