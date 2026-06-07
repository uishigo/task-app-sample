import { useState } from 'react';
import { Plus } from 'lucide-react';
import { statusColors } from '../styles';
import type { Task, TaskFormData, TaskStatus, NotificationSettings } from '../types';
import { TaskCard } from './TaskCard';
import { Modal } from './Modal';
import { TaskForm } from './TaskForm';

type SortKey = 'none' | 'priority' | 'deadline';

const priorityOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };

function sortTasks(tasks: Task[], key: SortKey): Task[] {
  if (key === 'none') return tasks;
  return [...tasks].sort((a, b) => {
    if (key === 'priority') {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    if (!a.due_date && !b.due_date) return 0;
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
  });
}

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
  const [sortKey, setSortKey] = useState<SortKey>('none');

  const handleAdd = async (data: TaskFormData) => {
    await onAdd(data);
    setCreating(false);
  };

  return (
    <div style={{ padding: 24, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: '#1e293b' }}>タスク一覧</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 13, color: '#64748b' }}>ソート:</span>
            {(['none', 'priority', 'deadline'] as SortKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setSortKey(key)}
                style={{
                  padding: '4px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  border: '1px solid',
                  borderColor: sortKey === key ? '#2563eb' : '#e2e8f0',
                  background: sortKey === key ? '#eff6ff' : '#fff',
                  color: sortKey === key ? '#2563eb' : '#64748b',
                  transition: 'all 0.15s',
                }}
              >
                {key === 'none' ? 'なし' : key === 'priority' ? '優先度' : '期限'}
              </button>
            ))}
          </div>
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
      </div>

      {error && <p style={{ color: '#dc2626', marginBottom: 16 }}>{error}</p>}
      {loading && <p style={{ color: '#64748b' }}>読み込み中...</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {columns.map((status) => {
          const col = statusColors[status];
          const filtered = sortTasks(tasks.filter((t) => t.status === status), sortKey);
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
