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

interface DropTarget {
  status: TaskStatus;
  insertBeforeId: number | null;
}

export function TaskBoard({ tasks, loading, error, settingsList, onAdd, onUpdate, onDelete }: Props) {
  const [creating, setCreating] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('none');
  const [userOrder, setUserOrder] = useState<Record<TaskStatus, number[]>>({ todo: [], in_progress: [], done: [] });
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const getColumnTasks = (status: TaskStatus): Task[] => {
    const statusTasks = tasks.filter(t => t.status === status);
    const orderedIds = userOrder[status].filter(id => statusTasks.some(t => t.id === id));
    const newTasks = statusTasks.filter(t => !userOrder[status].includes(t.id));
    return [
      ...orderedIds.map(id => statusTasks.find(t => t.id === id)!),
      ...newTasks,
    ];
  };

  const handleAdd = async (data: TaskFormData) => {
    await onAdd(data);
    setCreating(false);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDropTarget(null);
  };

  const handleCardDragOver = (e: React.DragEvent<HTMLDivElement>, targetId: number, status: TaskStatus) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggingId === null || draggingId === targetId) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const isTop = e.clientY < rect.top + rect.height / 2;

    if (isTop) {
      setDropTarget({ status, insertBeforeId: targetId });
    } else {
      const colTasks = getColumnTasks(status);
      const idx = colTasks.findIndex(t => t.id === targetId);
      const nextId = idx < colTasks.length - 1 ? colTasks[idx + 1].id : null;
      setDropTarget({ status, insertBeforeId: nextId });
    }
  };

  const handleColumnDragOver = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    if (draggingId === null) return;
    setDropTarget({ status, insertBeforeId: null });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    if (draggingId === null) return;

    const taskId = draggingId;
    const fromTask = tasks.find(t => t.id === taskId);
    if (!fromTask) return;

    const fromStatus = fromTask.status;
    const insertBeforeId = dropTarget?.insertBeforeId ?? null;

    setUserOrder(prev => {
      const next: Record<TaskStatus, number[]> = { ...prev };
      next[fromStatus] = prev[fromStatus].filter((id: number) => id !== taskId);
      const baseTarget = (fromStatus === status ? next[fromStatus] : prev[status]).filter((id: number) => id !== taskId);
      if (insertBeforeId === null) {
        next[status] = [...baseTarget, taskId];
      } else {
        const idx = baseTarget.indexOf(insertBeforeId);
        const arr = [...baseTarget];
        arr.splice(idx === -1 ? arr.length : idx, 0, taskId);
        next[status] = arr;
      }
      return next;
    });

    if (fromStatus !== status) {
      onUpdate(taskId, { status });
    }

    setDraggingId(null);
    setDropTarget(null);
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
          const colTasks = getColumnTasks(status);
          const filtered = sortKey === 'none' ? colTasks : sortTasks(colTasks, sortKey);
          const isDropCol = dropTarget?.status === status && draggingId !== null;

          return (
            <div
              key={status}
              onDragOver={(e) => handleColumnDragOver(e, status)}
              onDrop={(e) => handleDrop(e, status)}
              style={{
                background: isDropCol ? '#f0f7ff' : '#f8fafc',
                borderRadius: 12, padding: 16,
                border: `2px ${isDropCol ? 'dashed #2563eb' : 'solid transparent'}`,
                transition: 'background 0.15s, border-color 0.15s',
                minHeight: 100,
              }}
            >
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
                <div key={task.id}>
                  {isDropCol && dropTarget?.insertBeforeId === task.id && (
                    <div style={{ height: 3, background: '#2563eb', borderRadius: 2, margin: '2px 0 6px' }} />
                  )}
                  <TaskCard
                    task={task}
                    settingsList={settingsList}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                    isDragging={draggingId === task.id}
                    onDragStart={() => setDraggingId(task.id)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e: React.DragEvent<HTMLDivElement>) => handleCardDragOver(e, task.id, status)}
                  />
                </div>
              ))}

              {isDropCol && dropTarget?.insertBeforeId === null && (
                <div style={{ height: 3, background: '#2563eb', borderRadius: 2, margin: '2px 0' }} />
              )}

              {filtered.length === 0 && !draggingId && (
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
