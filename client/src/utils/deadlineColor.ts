import type { NotificationSettings } from '../types';

/**
 * 期限の緊急度に応じた 5 段階のカラーパレット。
 * インデックス 0 が最高緊急（赤）、4 が最低緊急（淡黄）。
 * getTierColors で必要な段数だけ等間隔にサンプリングして使う。
 */
export const DEADLINE_COLOR_STOPS = [
  { bg: '#fee2e2', border: '#fca5a5', text: '#991b1b', accent: '#dc2626' },
  { bg: '#ffedd5', border: '#fdba74', text: '#9a3412', accent: '#ea580c' },
  { bg: '#fef3c7', border: '#fcd34d', text: '#92400e', accent: '#d97706' },
  { bg: '#fefce8', border: '#fde68a', text: '#854d0e', accent: '#ca8a04' },
  { bg: '#fffbeb', border: '#fde047', text: '#713f12', accent: '#a16207' },
];

export type DeadlineColor = typeof DEADLINE_COLOR_STOPS[0];

/** NotificationSettings をミリ秒に変換する */
export function toMs(s: NotificationSettings): number {
  return s.unit === 'hours' ? s.value * 3600000 : s.value * 86400000;
}

/**
 * n 個のアラート設定に対して DEADLINE_COLOR_STOPS から等間隔で色を選ぶ。
 * 例: n=2 → インデックス 0, 4 の色。n=5 → 全 5 色。
 */
export function getTierColors(n: number): DeadlineColor[] {
  if (n === 1) return [DEADLINE_COLOR_STOPS[0]];
  return Array.from({ length: n }, (_, i) =>
    DEADLINE_COLOR_STOPS[Math.round(i * (DEADLINE_COLOR_STOPS.length - 1) / (n - 1))]
  );
}

/** 設定をラベル文字列に変換する（例: "3日以内"） */
export function settingLabel(s: NotificationSettings): string {
  return `${s.value}${s.unit === 'hours' ? '時間' : '日'}以内`;
}

/**
 * タスクの期限と通知設定リストを照合し、該当するアラート tier の色を返す。
 * - 期限なし・設定なし・どの tier にも当てはまらない場合は null（色付けなし）
 * - 期限切れ（diff <= 0）は最高緊急色（インデックス 0）
 * - 各 tier は「前の閾値 < diff <= この閾値」に入るタスクに対応する
 */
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
