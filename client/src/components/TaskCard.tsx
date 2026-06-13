import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { badge, priorityColors } from '../styles';
import type { Task, TaskFormData, NotificationSettings } from '../types';
import { getDeadlineColor } from '../utils/deadlineColor';
import { formatDueDateFull } from '../utils/dateFormat';
import { Modal } from './Modal';
import { TaskForm } from './TaskForm';

// 表示対象タスク・通知設定・CRUD ハンドラ・ドラッグ操作コールバックをまとめたプロパティ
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

/**
 * 単一タスクのカードコンポーネント。
 * - ドラッグ中は opacity を下げてドラッグ元を視覚的に示す
 * - 期限が通知設定の閾値内に入ると期限バッジをアラート色で表示する
 */
export function TaskCard({ task, settingsList, onUpdate, onDelete, isDragging, onDragStart, onDragEnd, onDragOver }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleUpdate = async (data: TaskFormData) => {
    await onUpdate(task.id, data);
    setEditing(false);
  };

  const handleDelete = () => {
    setConfirmingDelete(false);
    onDelete(task.id);
  };

  // 通知設定と現在時刻を照合して期限アラート色を決定する（null = 色なし）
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
            <button onClick={() => setConfirmingDelete(true)} style={{ ...iconBtn, color: '#ef4444' }}>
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
              // アラート閾値内: tier に対応した色で期限を強調表示する
              <span style={{
                fontSize: 11,
                color: deadlineColor.text,
                background: deadlineColor.bg,
                border: `1px solid ${deadlineColor.border}`,
                borderRadius: 4,
                padding: '1px 6px',
                fontWeight: 600,
              }}>
                期限: {formatDueDateFull(task.due_date)}
              </span>
            ) : (
              // アラート閾値外: グレーで通常表示する
              <span style={{ fontSize: 11, color: '#94a3b8' }}>期限: {formatDueDateFull(task.due_date)}</span>
            )
          )}
        </div>
      </div>
      {editing && (
        <Modal title="タスクを編集" onClose={() => setEditing(false)}>
          <TaskForm initial={task} onSubmit={handleUpdate} onCancel={() => setEditing(false)} />
        </Modal>
      )}
      {confirmingDelete && (
        <Modal title="タスクの削除" onClose={() => setConfirmingDelete(false)}>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: 14 }}>
            「{task.title}」を削除しますか？この操作は元に戻せません。
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button onClick={() => setConfirmingDelete(false)} style={cancelBtn}>キャンセル</button>
            <button onClick={handleDelete} style={deleteBtn}>削除する</button>
          </div>
        </Modal>
      )}
    </>
  );
}


const iconBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: '#94a3b8', padding: 4, borderRadius: 6,
  display: 'flex', alignItems: 'center',
};

const cancelBtn: React.CSSProperties = {
  padding: '8px 16px', borderRadius: 8, border: '1px solid #e2e8f0',
  background: '#fff', color: '#475569', cursor: 'pointer', fontSize: 14,
};

const deleteBtn: React.CSSProperties = {
  padding: '8px 16px', borderRadius: 8, border: 'none',
  background: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600,
};
