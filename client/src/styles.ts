import type { TaskPriority, TaskStatus } from './types';

export const statusColors: Record<TaskStatus, { bg: string; text: string; label: string }> = {
  todo: { bg: '#e2e8f0', text: '#475569', label: 'Todo' },
  in_progress: { bg: '#dbeafe', text: '#1d4ed8', label: 'In Progress' },
  done: { bg: '#dcfce7', text: '#15803d', label: 'Done' },
};

export const priorityColors: Record<TaskPriority, { bg: string; text: string; label: string }> = {
  high: { bg: '#fee2e2', text: '#dc2626', label: 'High' },
  medium: { bg: '#fef9c3', text: '#a16207', label: 'Medium' },
  low: { bg: '#f0fdf4', text: '#16a34a', label: 'Low' },
};

export const badge = (colors: { bg: string; text: string }): React.CSSProperties => ({
  backgroundColor: colors.bg,
  color: colors.text,
  padding: '2px 8px',
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  display: 'inline-block',
});
