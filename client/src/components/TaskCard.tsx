import { useState } from 'react';
import { Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { badge, priorityColors } from '../styles';
import type { Task, TaskFormData, TaskStatus } from '../types';
import { Modal } from './Modal';
import { TaskForm } from './TaskForm';

interface Props {
  task: Task;
  onUpdate: (id: number, data: Partial<TaskFormData>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const statusOrder: TaskStatus[] = ['todo', 'in_progress', 'done'];

export function TaskCard({ task, onUpdate, onDelete }: Props) {
  const [editing, setEditing] = useState(false);

  const nextStatus = () => {
    const idx = statusOrder.indexOf(task.status);
    if (idx < statusOrder.length - 1) {
      onUpdate(task.id, { status: statusOrder[idx + 1] });
    }
  };

  const prevStatus = () => {
    const idx = statusOrder.indexOf(task.status);
    if (idx > 0) {
      onUpdate(task.id, { status: statusOrder[idx - 1] });
    }
  };

  const handleUpdate = async (data: TaskFormData) => {
    await onUpdate(task.id, data);
    setEditing(false);
  };

  return (
    <>
      <div style={{
        background: '#fff', borderRadius: 10, padding: 14,
        boxShadow: '0 1px 4px rgba(0,0,0,0.07)', marginBottom: 10,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <span style={{ fontWeight: 600, fontSize: 14, color: '#1e293b', flex: 1, wordBreak: 'break-word' }}>
            {task.title}
          </span>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            <button onClick={() => setEditing(true)} style={iconBtn}>
              <Pencil size={14} />
            </button>
            <button onClick={() => onDelete(task.id)} style={{ ...iconBtn, color: '#ef4444' }}>
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        {task.description && (
          <p style={{ fontSize: 12, color: '#64748b', margin: '6px 0 0', lineHeight: 1.5 }}>
            {task.description}
          </p>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
          <span style={badge(priorityColors[task.priority])}>{priorityColors[task.priority].label}</span>
          {task.due_date && (
            <span style={{ fontSize: 11, color: '#94a3b8' }}>期限: {formatDueDate(task.due_date)}</span>
          )}
          <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
            {task.status !== 'todo' && (
              <button onClick={prevStatus} style={{ ...iconBtn, display: 'flex', alignItems: 'center', gap: 2, fontSize: 11, color: '#64748b' }}>
                <ChevronLeft size={12} /> 前へ
              </button>
            )}
            {task.status !== 'done' && (
              <button onClick={nextStatus} style={{ ...iconBtn, display: 'flex', alignItems: 'center', gap: 2, fontSize: 11, color: '#2563eb' }}>
                次へ <ChevronRight size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
      {editing && (
        <Modal title="タスクを編集" onClose={() => setEditing(false)}>
          <TaskForm initial={task} onSubmit={handleUpdate} onCancel={() => setEditing(false)} />
        </Modal>
      )}
    </>
  );
}

function formatDueDate(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!match) return value;
  const [, year, month, day, hour, min] = match;
  return hour ? `${year}/${month}/${day} ${hour}:${min}` : `${year}/${month}/${day}`;
}

const iconBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: '#94a3b8', padding: 4, borderRadius: 6,
  display: 'flex', alignItems: 'center',
};
