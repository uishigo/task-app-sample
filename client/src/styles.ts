import type { CSSProperties } from 'react';
import type { TaskPriority, TaskStatus } from './types';

/** ステータスごとのバッジ色とラベル文字列 */
export const statusColors: Record<TaskStatus, { bg: string; text: string; label: string }> = {
  todo: { bg: '#f1f5f9', text: '#64748b', label: 'Todo' },
  in_progress: { bg: '#f1f5f9', text: '#64748b', label: 'In Progress' },
  done: { bg: '#f1f5f9', text: '#64748b', label: 'Done' },
};

/** 優先度ごとのバッジ色とラベル文字列 */
export const priorityColors: Record<TaskPriority, { bg: string; text: string; label: string }> = {
  high: { bg: '#fee2e2', text: '#dc2626', label: 'High' },
  medium: { bg: '#fef9c3', text: '#a16207', label: 'Medium' },
  low: { bg: '#f0fdf4', text: '#16a34a', label: 'Low' },
};

/** フォームのラベル共通スタイル */
export const formLabel: CSSProperties = {
  display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6,
};

/** フォームの入力欄共通スタイル（input / textarea / select で共用） */
export const formInput: CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1px solid #d1d5db',
  borderRadius: 8, fontSize: 14, boxSizing: 'border-box',
};

/** 背景色・テキスト色を受け取り、丸角のバッジスタイルを返す */
export const badge = (colors: { bg: string; text: string }): CSSProperties => ({
  backgroundColor: colors.bg,
  color: colors.text,
  padding: '2px 8px',
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  display: 'inline-block',
});
