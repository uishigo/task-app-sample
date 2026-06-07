import { useState } from 'react';
import { Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { badge, priorityColors } from '../styles';
import type { Task, TaskFormData, TaskStatus, NotificationSettings } from '../types';
import { getDeadlineColor } from '../utils/deadlineColor';
import { Modal } from './Modal';
import { TaskForm } from './TaskForm';

interface Props {
  task: Task;
  settingsList: NotificationSettings[];
  onUpdate: (id: number, data: Partial<TaskFormData>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  isDragging?: boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void;
}

const statusOrder: TaskStatus[] = ['todo', 'in_progress', 'done'];

export function TaskCard({ task, settingsList, onUpdate, onDelete, isDragging, onDragStart, onDragEnd, onDragOver }: Props) {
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

  const deadlineColor = getDeadlineColor(task.due_date, settingsList);

  return (
    <>
      <div
        draggable={true}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragOver={onDragOver}
        style={{
          background: '#fff', borderRadius: 10, padding: 14,
          boxShadow: '0 1px 4px rgba(0,0,0,0.07)', marginBottom: 10,
          opacity: isDragging ? 0.4 : 1,
          cursor: 'grab',
          transition: 'opacity 0.15s',
        }}
      >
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
            deadlineColor ? (
              <span style={{
                fontSize: 11,
                color: deadlineColor.text,
                background: deadlineColor.bg,
                border: `1px solid ${deadlineColor.border}`,
                borderRadius: 4,
                padding: '1px 6px',
                fontWeight: 600,
              }}>
                期限: {formatDueDate(task.due_date)}
              </span>
            ) : (
              <span style={{ fontSize: 11, color: '#94a3b8' }}>期限: {formatDueDate(task.due_date)}</span>
            )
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
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}/${month}/${day} ${hours}:${minutes}`;
}

const iconBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: '#94a3b8', padding: 4, borderRadius: 6,
  display: 'flex', alignItems: 'center',
};
