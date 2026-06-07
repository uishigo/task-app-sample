/** タスクの進行状態。カンバンボードの列に対応する */
export type TaskStatus = 'todo' | 'in_progress' | 'done';

/** タスクの優先度。high → medium → low の順で重要度が下がる */
export type TaskPriority = 'high' | 'medium' | 'low';

/** DB から取得するタスクの完全な形 */
export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** ISO 8601 文字列。期限なしの場合は null */
  due_date: string | null;
  user_id: string;
  created_at: string;
  updated_at: string | null;
  /** カラム内の表示順。小さい値が上に表示される。null は未設定（カラム末尾に表示） */
  sort_order: number | null;
}

/** タスク作成・更新フォームで扱うデータ。id や自動生成フィールドを含まない */
export interface TaskFormData {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** datetime-local 形式（例: "2024-12-31T09:00"）。空文字は期限なし */
  due_date: string;
}

/** 期限アラートの時間単位 */
export type NotificationUnit = 'hours' | 'days';

/** 単一の期限アラート設定。「X 時間前」または「X 日前」に通知する */
export interface NotificationSettings {
  unit: NotificationUnit;
  value: number;
}
