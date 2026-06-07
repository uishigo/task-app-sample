import { useForm } from '../hooks/useForm';
import type { Task, TaskFormData } from '../types';

const defaultForm: TaskFormData = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  due_date: '',
};

interface Props {
  initial?: Task;
  onSubmit: (data: TaskFormData) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({ initial, onSubmit, onCancel }: Props) {
  const { values, handleChange } = useForm<TaskFormData>(
    initial
      ? {
          title: initial.title,
          description: initial.description,
          status: initial.status,
          priority: initial.priority,
          due_date: initial.due_date ?? '',
        }
      : defaultForm
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(values);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>タイトル *</label>
        <input
          name="title"
          value={values.title}
          onChange={handleChange}
          required
          maxLength={100}
          style={inputStyle}
        />
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>説明</label>
        <textarea
          name="description"
          value={values.description}
          onChange={handleChange}
          maxLength={1000}
          rows={3}
          style={{ ...inputStyle, resize: 'vertical' }}
        />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        <div>
          <label style={labelStyle}>ステータス</label>
          <select name="status" value={values.status} onChange={handleChange} style={inputStyle}>
            <option value="todo">Todo</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div>
          <label style={labelStyle}>優先度</label>
          <select name="priority" value={values.priority} onChange={handleChange} style={inputStyle}>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={labelStyle}>期日</label>
        <input
          type="date"
          name="due_date"
          value={values.due_date}
          onChange={handleChange}
          style={inputStyle}
        />
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" onClick={onCancel} style={cancelBtnStyle}>キャンセル</button>
        <button type="submit" style={submitBtnStyle}>{initial ? '更新' : '作成'}</button>
      </div>
    </form>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 5,
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '7px 10px', border: '1px solid #d1d5db',
  borderRadius: 8, fontSize: 14, boxSizing: 'border-box',
};

const submitBtnStyle: React.CSSProperties = {
  padding: '8px 20px', background: '#2563eb', color: '#fff',
  border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 20px', background: '#f1f5f9', color: '#374151',
  border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer',
};
