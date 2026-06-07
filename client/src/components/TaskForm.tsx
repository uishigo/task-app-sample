import { useForm } from '../hooks/useForm';
import type { Task, TaskFormData } from '../types';

const defaultForm: TaskFormData = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  due_date: '',
};

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '10', '20', '30', '40', '50'];

function toDatetimeLocalValue(value: string): string {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

interface Props {
  initial?: Task;
  onSubmit: (data: TaskFormData) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({ initial, onSubmit, onCancel }: Props) {
  const { values, handleChange, setValues } = useForm<TaskFormData>(
    initial
      ? {
          title: initial.title,
          description: initial.description,
          status: initial.status,
          priority: initial.priority,
          due_date: toDatetimeLocalValue(initial.due_date ?? ''),
        }
      : defaultForm
  );

  const [datePart = '', timePart = ''] = values.due_date.split('T');
  const [currentHour = '00', currentMinute = '00'] = timePart ? timePart.split(':') : [];

  const handleDatePartChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = e.target.value;
    setValues((prev) => ({
      ...prev,
      due_date: d ? `${d}T${currentHour}:${currentMinute}` : '',
    }));
  };

  const handleHourChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!datePart) return;
    setValues((prev) => ({ ...prev, due_date: `${datePart}T${e.target.value}:${currentMinute}` }));
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!datePart) return;
    setValues((prev) => ({ ...prev, due_date: `${datePart}T${currentHour}:${e.target.value}` }));
  };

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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 6, alignItems: 'center' }}>
          <input
            type="date"
            value={datePart}
            onChange={handleDatePartChange}
            style={inputStyle}
          />
          <select
            value={currentHour}
            onChange={handleHourChange}
            disabled={!datePart}
            style={{ ...inputStyle, width: 'auto' }}
          >
            {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
          <span style={{ color: '#374151', fontWeight: 600 }}>:</span>
          <select
            value={currentMinute}
            onChange={handleMinuteChange}
            disabled={!datePart}
            style={{ ...inputStyle, width: 'auto' }}
          >
            {MINUTES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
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
