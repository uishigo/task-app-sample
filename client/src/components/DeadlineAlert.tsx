import { useState, useMemo } from 'react';
import { X, Bell } from 'lucide-react';
import type { Task, NotificationSettings } from '../types';

interface Props {
  tasks: Task[];
  settingsList: NotificationSettings[];
}

function formatDueDate(dueDate: string): string {
  const d = new Date(dueDate);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  return `${month}/${day} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

function toMs(s: NotificationSettings): number {
  return s.unit === 'hours' ? s.value * 3600000 : s.value * 86400000;
}

function settingLabel(s: NotificationSettings): string {
  return `${s.value}${s.unit === 'hours' ? '時間' : '日'}以内`;
}

// 赤→橙→アンバー→黄→薄黄 の5段階。tierIndex=0が最も緊急
const COLOR_STOPS = [
  { bg: '#fee2e2', border: '#fca5a5', text: '#991b1b', accent: '#dc2626' },
  { bg: '#ffedd5', border: '#fdba74', text: '#9a3412', accent: '#ea580c' },
  { bg: '#fef3c7', border: '#fcd34d', text: '#92400e', accent: '#d97706' },
  { bg: '#fefce8', border: '#fde68a', text: '#854d0e', accent: '#ca8a04' },
  { bg: '#fffbeb', border: '#fde047', text: '#713f12', accent: '#a16207' },
];

function getTierColors(n: number) {
  if (n === 1) return [COLOR_STOPS[0]];
  return Array.from({ length: n }, (_, i) =>
    COLOR_STOPS[Math.round(i * (COLOR_STOPS.length - 1) / (n - 1))]
  );
}

function dismissKey(task: Task): string {
  return `${task.id}:${task.due_date ?? ''}`;
}

export function DeadlineAlert({ tasks, settingsList }: Props) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const tiersWithColors = useMemo(() => {
    if (settingsList.length === 0) return [];
    const now = new Date();
    const sorted = [...settingsList].sort((a, b) => toMs(a) - toMs(b));
    const colors = getTierColors(sorted.length);

    return sorted.map((setting, i) => {
      const thresholdMs = toMs(setting);
      const prevMs = i > 0 ? toMs(sorted[i - 1]) : 0;

      const tierTasks = tasks
        .filter(task => {
          if (!task.due_date || task.status === 'done') return false;
          const diff = new Date(task.due_date).getTime() - now.getTime();
          return diff > prevMs && diff <= thresholdMs;
        })
        .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());

      return { setting, tierTasks, color: colors[i] };
    });
  }, [tasks, settingsList]);

  const visibleTiers = tiersWithColors
    .map(tier => ({
      ...tier,
      visibleTasks: tier.tierTasks.filter(t => !dismissed.has(dismissKey(t))),
    }))
    .filter(tier => tier.visibleTasks.length > 0);

  if (visibleTiers.length === 0) return null;

  const dismissTask = (task: Task) => {
    setDismissed(prev => new Set([...prev, dismissKey(task)]));
  };

  return (
    <div style={{
      background: '#fffbeb',
      borderBottom: '1px solid #fcd34d',
      padding: '10px 24px',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12,
    }}>
      <Bell size={18} style={{ color: '#d97706', flexShrink: 0, marginTop: 3 }} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {visibleTiers.map((tier, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{
              fontSize: 12,
              fontWeight: 700,
              color: tier.color.accent,
              minWidth: 56,
              flexShrink: 0,
            }}>
              {settingLabel(tier.setting)}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {tier.visibleTasks.map(task => (
                <span
                  key={task.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    background: tier.color.bg,
                    border: `1px solid ${tier.color.border}`,
                    borderRadius: 6,
                    padding: '2px 4px 2px 10px',
                    fontSize: 12,
                    color: tier.color.text,
                  }}
                >
                  {task.title}
                  <span style={{ color: tier.color.accent, marginLeft: 4 }}>
                    {formatDueDate(task.due_date!)}
                  </span>
                  <button
                    onClick={() => dismissTask(task)}
                    aria-label={`${task.title}を閉じる`}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: tier.color.accent,
                      padding: '2px 3px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
