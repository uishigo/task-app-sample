import { useForm } from '../hooks/useForm';
import { formLabel, formInput } from '../styles';
import type { Task, TaskFormData } from '../types';

/** 新規作成時のデフォルト値 */
const defaultForm: TaskFormData = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  due_date: '',
};

/** 時刻の時ドロップダウン用（00〜23） */
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
/** 時刻の分ドロップダウン用（5分刻み） */
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

/**
 * ISO / datetime-local 文字列を <input type="date"> + セレクトボックスで扱える
 * "YYYY-MM-DDTHH:MM" 形式に変換する。
 * DB の ISO 8601 値（UTC）をそのまま new Date() すると現地時間に変換されるため、
 * フォームでの表示は常にローカルタイムとなる。
 */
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

/** タスク作成・編集フォームのプロパティ */
interface Props {
  /** 渡すと編集モード（既存値でフォームを初期化する） */
  initial?: Task;
  onSubmit: (data: TaskFormData) => Promise<void>;
  onCancel: () => void;
}

/**
 * タスク作成・編集フォーム。
 * 期日は日付ピッカーと時/分セレクトボックスに分割して管理し、
 * due_date フィールドを "YYYY-MM-DDTHH:MM" 形式で保持する。
 */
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

  // due_date を日付部分と時刻部分に分割して各コントロールにバインドする
  const [datePart = '', timePart = ''] = values.due_date.split('T');
  const [currentHour = '00', currentMinute = '00'] = timePart ? timePart.split(':') : [];

  /** 日付ピッカーが変わったとき: 時刻部分を維持したまま日付だけ更新する */
  const handleDatePartChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = e.target.value;
    setValues((prev) => ({
      ...prev,
      due_date: d ? `${d}T${currentHour}:${currentMinute}` : '',
    }));
  };

  /** 時セレクトが変わったとき: 日付未選択なら何もしない */
  const handleHourChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!datePart) return;
    setValues((prev) => ({ ...prev, due_date: `${datePart}T${e.target.value}:${currentMinute}` }));
  };

  /** 分セレクトが変わったとき: 日付未選択なら何もしない */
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
        <label style={formLabel}>タイトル *</label>
        <input
          name="title"
          value={values.title}
          onChange={handleChange}
          required
          maxLength={100}
          style={formInput}
        />
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={formLabel}>説明</label>
        <textarea
          name="description"
          value={values.description}
          onChange={handleChange}
          maxLength={1000}
          rows={3}
          style={{ ...formInput, resize: 'vertical' }}
        />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        <div>
          <label style={formLabel}>ステータス</label>
          <select name="status" value={values.status} onChange={handleChange} style={formInput}>
            <option value="todo">Todo</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div>
          <label style={formLabel}>優先度</label>
          <select name="priority" value={values.priority} onChange={handleChange} style={formInput}>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={formLabel}>期日</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 6, alignItems: 'center' }}>
          <input
            type="date"
            value={datePart}
            onChange={handleDatePartChange}
            style={formInput}
          />
          {/* 日付が未選択の間は時刻セレクトを無効化する */}
          <select
            value={currentHour}
            onChange={handleHourChange}
            disabled={!datePart}
            style={{ ...formInput, width: 'auto' }}
          >
            {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
          <span style={{ color: '#374151', fontWeight: 600 }}>:</span>
          <select
            value={currentMinute}
            onChange={handleMinuteChange}
            disabled={!datePart}
            style={{ ...formInput, width: 'auto' }}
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


const submitBtnStyle: React.CSSProperties = {
  padding: '8px 20px', background: '#2563eb', color: '#fff',
  border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 20px', background: '#f1f5f9', color: '#374151',
  border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer',
};
