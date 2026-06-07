import { useAuth } from './hooks/useAuth';
import { useTasks } from './hooks/useTasks';
import { AuthForm } from './components/AuthForm';
import { Header } from './components/Header';
import { TaskBoard } from './components/TaskBoard';

function App() {
  const { session, loading, signOut } = useAuth();
  const { tasks, loading: tasksLoading, error, addTask, updateTask, deleteTask } = useTasks(session?.user.id);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#64748b' }}>読み込み中...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthForm />;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f1f5f9' }}>
      <Header session={session} onSignOut={signOut} />
      <TaskBoard
        tasks={tasks}
        loading={tasksLoading}
        error={error}
        onAdd={addTask}
        onUpdate={updateTask}
        onDelete={deleteTask}
      />
    </div>
  );
}

export default App;
