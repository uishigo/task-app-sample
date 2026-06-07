import type { NotificationSettings } from '../types';

export const DEADLINE_COLOR_STOPS = [
  { bg: '#fee2e2', border: '#fca5a5', text: '#991b1b', accent: '#dc2626' },
  { bg: '#ffedd5', border: '#fdba74', text: '#9a3412', accent: '#ea580c' },
  { bg: '#fef3c7', border: '#fcd34d', text: '#92400e', accent: '#d97706' },
  { bg: '#fefce8', border: '#fde68a', text: '#854d0e', accent: '#ca8a04' },
  { bg: '#fffbeb', border: '#fde047', text: '#713f12', accent: '#a16207' },
];

export type DeadlineColor = typeof DEADLINE_COLOR_STOPS[0];

export function toMs(s: NotificationSettings): number {
  return s.unit === 'hours' ? s.value * 3600000 : s.value * 86400000;
}

export function getTierColors(n: number): DeadlineColor[] {
  if (n === 1) return [DEADLINE_COLOR_STOPS[0]];
  return Array.from({ length: n }, (_, i) =>
    DEADLINE_COLOR_STOPS[Math.round(i * (DEADLINE_COLOR_STOPS.length - 1) / (n - 1))]
  );
}

export function settingLabel(s: NotificationSettings): string {
  return `${s.value}${s.unit === 'hours' ? '時間' : '日'}以内`;
}

/** タスクの期限に対応する色を返す。期限なし・設定なし・期限内でなければ null */
export function getDeadlineColor(
  dueDate: string | null,
  settingsList: NotificationSettings[]
): DeadlineColor | null {
  if (!dueDate || settingsList.length === 0) return null;
  const now = new Date();
  const diff = new Date(dueDate).getTime() - now.getTime();
  const sorted = [...settingsList].sort((a, b) => toMs(a) - toMs(b));
  const colors = getTierColors(sorted.length);

  if (diff <= 0) return colors[0]; // 期限切れ → 最高緊急色

  for (let i = 0; i < sorted.length; i++) {
    const thresholdMs = toMs(sorted[i]);
    const prevMs = i > 0 ? toMs(sorted[i - 1]) : 0;
    if (diff > prevMs && diff <= thresholdMs) return colors[i];
  }
  return null;
}
