import { useState } from 'react';
import { Plus } from 'lucide-react';
import { statusColors } from '../styles';
import type { Task, TaskFormData, TaskStatus, NotificationSettings } from '../types';
import { TaskCard } from './TaskCard';
import { Modal } from './Modal';
import { TaskForm } from './TaskForm';

interface Props {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  settingsList: NotificationSettings[];
  onAdd: (data: TaskFormData) => Promise<void>;
  onUpdate: (id: number, data: Partial<TaskFormData>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const columns: TaskStatus[] = ['todo', 'in_progress', 'done'];

export function TaskBoard({ tasks, loading, error, settingsList, onAdd, onUpdate, onDelete }: Props) {
  const [creating, setCreating] = useState(false);

  const handleAdd = async (data: TaskFormData) => {
    await onAdd(data);
    setCreating(false);
  };

  return (
    <div style={{ padding: 24, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: '#1e293b' }}>タスク一覧</h2>
        <button
          onClick={() => setCreating(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: '#2563eb', color: '#fff', border: 'none',
            borderRadius: 8, padding: '8px 16px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}
        >
          <Plus size={16} /> 新規タスク
        </button>
      </div>

      {error && <p style={{ color: '#dc2626', marginBottom: 16 }}>{error}</p>}
      {loading && <p style={{ color: '#64748b' }}>読み込み中...</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {columns.map((status) => {
          const col = statusColors[status];
          const filtered = tasks.filter((t) => t.status === status);
          return (
            <div key={status} style={{ background: '#f8fafc', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{
                  backgroundColor: col.bg, color: col.text,
                  padding: '3px 10px', borderRadius: 12, fontSize: 13, fontWeight: 700,
                }}>
                  {col.label}
                </span>
                <span style={{ fontSize: 13, color: '#94a3b8' }}>{filtered.length}</span>
              </div>
              {filtered.map((task) => (
                <TaskCard key={task.id} task={task} settingsList={settingsList} onUpdate={onUpdate} onDelete={onDelete} />
              ))}
              {filtered.length === 0 && (
                <p style={{ fontSize: 13, color: '#cbd5e1', textAlign: 'center', padding: '20px 0' }}>
                  タスクなし
                </p>
              )}
            </div>
          );
        })}
      </div>

      {creating && (
        <Modal title="新規タスク作成" onClose={() => setCreating(false)}>
          <TaskForm onSubmit={handleAdd} onCancel={() => setCreating(false)} />
        </Modal>
      )}
    </div>
  );
}
