import { useState, useMemo } from 'react';
import { X, Bell } from 'lucide-react';
import type { Task, NotificationSettings } from '../types';
import { toMs, getTierColors, settingLabel } from '../utils/deadlineColor';
import { formatDueDateShort } from '../utils/dateFormat';

// tasks: アラート対象の全タスク、settingsList: ユーザーが設定した通知条件の一覧
interface Props {
  tasks: Task[];
  settingsList: NotificationSettings[];
}

/**
 * タスクの非表示（dismiss）を識別するキー。
 * ID だけでなく due_date も含めることで、期限を変更したタスクが
 * 再びアラートに表示されるようにする。
 */
function dismissKey(task: Task): string {
  return `${task.id}:${task.due_date ?? ''}`;
}

/**
 * 期限が迫っているタスクを通知設定の tier ごとにまとめて表示するバナー。
 * - 完了済みタスクと dismissed タスクは表示しない
 * - 表示するタスクが 0 件なら null を返してバナー自体を非表示にする
 * - tier は通知設定を期限の短い順にソートし、各 tier に色を割り当てる
 */
export function DeadlineAlert({ tasks, settingsList }: Props) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const dismissTask = (task: Task) => {
    setDismissed(prev => new Set([...prev, dismissKey(task)]));
  };

  /**
   * 通知設定を昇順ソートし、各 tier に対して
   * 「前の tier の閾値 < 残り時間 <= この tier の閾値」のタスクを割り当てる。
   * settingsList か tasks が変わったときだけ再計算する。
   */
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

  // dismissed を除外し、タスクが残っている tier だけに絞り込む
  const visibleTiers = tiersWithColors
    .map(tier => ({
      ...tier,
      visibleTasks: tier.tierTasks.filter(t => !dismissed.has(dismissKey(t))),
    }))
    .filter(tier => tier.visibleTasks.length > 0);

  if (visibleTiers.length === 0) return null;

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
        {visibleTiers.map((tier) => (
          <div key={settingLabel(tier.setting)} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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
                    {formatDueDateShort(task.due_date!)}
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
