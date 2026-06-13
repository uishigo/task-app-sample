import { useState } from 'react';
import { Plus, Trash2, Bell, BellOff } from 'lucide-react';
import { Modal } from './Modal';
import type { NotificationSettings, NotificationUnit } from '../types';

type ListItem = NotificationSettings & { id: string };

/** 単位ごとの入力値上限 */
const MAX_VALUE: Record<NotificationUnit, number> = { hours: 23, days: 7 };

interface Props {
  settingsList: NotificationSettings[];
  onSave: (settingsList: NotificationSettings[]) => void;
  onClose: () => void;
  pushSupported: boolean;
  pushSubscribed: boolean;
  pushLoading: boolean;
  pushError: string | null;
  onSubscribe: () => void;
  onUnsubscribe: () => void;
}

/**
 * 期限アラート設定を編集するモーダル。
 * - 設定は最大 5 件まで追加できる
 * - 保存ボタンで onSave を呼び出すまで外部ステートには反映されない
 */
export function NotificationSettingsModal({
  settingsList, onSave, onClose,
  pushSupported, pushSubscribed, pushLoading, pushError,
  onSubscribe, onUnsubscribe,
}: Props) {
  // モーダル内のみで管理するローカルコピー。保存時に親へ渡す。
  const [list, setList] = useState<ListItem[]>(() =>
    settingsList.map(s => ({ ...s, id: crypto.randomUUID() }))
  );

  /**
   * 指定インデックスの設定を部分更新する。
   * 単位変更時に値が上限を超えていた場合は上限にクランプする。
   * - hours: 最大 23
   * - days: 最大 7
   */
  const updateItem = (index: number, patch: Partial<NotificationSettings>) => {
    setList(prev => prev.map((item, i) => {
      if (i !== index) return item;
      const next = { ...item, ...patch };
      const max = MAX_VALUE[next.unit];
      if (next.value > max) next.value = max;
      return next;
    }));
  };

  const removeItem = (index: number) => {
    setList(prev => prev.filter((_, i) => i !== index));
  };

  /** 設定を追加する。5 件を超える場合は何もしない */
  const addItem = () => {
    if (list.length >= 5) return;
    setList(prev => [...prev, { unit: 'hours', value: 1, id: crypto.randomUUID() }]);
  };

  /**
   * 数値入力フィールドの onChange ハンドラー。
   * 非数値・1未満・上限超過の入力を弾き、1〜max の範囲にクランプする。
   */
  const handleValueChange = (index: number, raw: string, unit: NotificationUnit) => {
    const n = parseInt(raw);
    if (isNaN(n)) return;
    updateItem(index, { value: Math.min(MAX_VALUE[unit], Math.max(1, n)) });
  };

  const handleSave = () => {
    onSave(list.map(({ unit, value }) => ({ unit, value })));
    onClose();
  };

  return (
    <Modal title="期限アラート設定" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 0' }}>

        {/* Web Push 購読セクション */}
        {pushSupported && (
          <div style={{
            padding: '12px 14px',
            borderRadius: 8,
            border: `1px solid ${pushSubscribed ? '#bbf7d0' : '#e5e7eb'}`,
            background: pushSubscribed ? '#f0fdf4' : '#f9fafb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'flex', alignItems: 'center', gap: 6 }}>
                {pushSubscribed ? <Bell size={14} color="#16a34a" /> : <BellOff size={14} color="#9ca3af" />}
                ブラウザ通知（バックグラウンド）
              </div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                {pushSubscribed
                  ? 'ブラウザを閉じていても期限アラートが届きます'
                  : '有効にするとブラウザを閉じていても通知が届きます'}
              </div>
              {pushError && <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{pushError}</div>}
            </div>
            <button
              onClick={pushSubscribed ? onUnsubscribe : onSubscribe}
              disabled={pushLoading}
              style={{
                padding: '6px 14px',
                border: 'none',
                borderRadius: 6,
                background: pushSubscribed ? '#fee2e2' : '#2563eb',
                color: pushSubscribed ? '#dc2626' : '#fff',
                cursor: pushLoading ? 'not-allowed' : 'pointer',
                fontSize: 12,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                opacity: pushLoading ? 0.7 : 1,
              }}
            >
              {pushLoading ? '処理中...' : pushSubscribed ? '解除する' : '有効にする'}
            </button>
          </div>
        )}

        {list.map((item, i) => (
          <div
            key={item.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              background: '#f9fafb',
            }}
          >
            <div style={{ display: 'flex', gap: 16, flex: 1 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, cursor: 'pointer' }}>
                <input
                  type="radio"
                  checked={item.unit === 'hours'}
                  onChange={() => updateItem(i, { unit: 'hours' })}
                />
                時間前
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, cursor: 'pointer' }}>
                <input
                  type="radio"
                  checked={item.unit === 'days'}
                  onChange={() => updateItem(i, { unit: 'days' })}
                />
                日前
              </label>
            </div>
            <input
              type="number"
              min={1}
              max={item.unit === 'hours' ? 23 : 7}
              value={item.value}
              onChange={e => handleValueChange(i, e.target.value, item.unit)}
              style={{
                width: 60,
                padding: '4px 8px',
                border: '1px solid #d1d5db',
                borderRadius: 6,
                fontSize: 14,
                textAlign: 'center',
              }}
            />
            <span style={{ fontSize: 13, color: '#6b7280', minWidth: 20 }}>
              {item.unit === 'hours' ? '時間' : '日'}
            </span>
            <button
              onClick={() => removeItem(i)}
              aria-label="削除"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#ef4444',
                padding: 4,
                display: 'flex',
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}

        {list.length === 0 && (
          <div style={{
            padding: '12px 14px',
            borderRadius: 8,
            border: '1px solid #fde68a',
            background: '#fffbeb',
            fontSize: 13,
            color: '#92400e',
          }}>
            アラートが0件です。保存すると期限通知は届きません。
          </div>
        )}

        {list.length < 5 && (
          <button
            onClick={addItem}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '8px',
              border: '1px dashed #d1d5db',
              borderRadius: 8,
              background: 'none',
              cursor: 'pointer',
              color: '#6b7280',
              fontSize: 13,
            }}
          >
            <Plus size={14} />
            アラートを追加（{list.length}/5）
          </button>
        )}

        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 8,
          paddingTop: 12,
          marginTop: 4,
          borderTop: '1px solid #e5e7eb',
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              background: '#fff',
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            キャンセル
          </button>
          <button
            onClick={handleSave}
            style={{
              padding: '6px 16px',
              border: 'none',
              borderRadius: 6,
              background: '#2563eb',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            保存
          </button>
        </div>
      </div>
    </Modal>
  );
}
