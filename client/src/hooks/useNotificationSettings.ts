import { useState } from 'react';
import type { NotificationSettings } from '../types';

/** localStorage のキー。設定フォーマットを変更した場合はバージョンを上げてリセットする */
const STORAGE_KEY = 'deadline_notification_settings_v2';

/** 初回アクセス時や設定がない場合に使うデフォルト値（1時間前、1日前、3日前） */
const DEFAULT_SETTINGS_LIST: NotificationSettings[] = [
  { unit: 'hours', value: 1 },
  { unit: 'days', value: 1 },
  { unit: 'days', value: 3 },
];

/**
 * 期限アラート設定を localStorage に永続化するフック。
 * - 初期化時に localStorage から復元し、破損データの場合はデフォルトにフォールバックする
 * - updateSettingsList で更新すると localStorage とステートを同時に書き換える
 */
export function useNotificationSettings() {
  const [settingsList, setSettingsList] = useState<NotificationSettings[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : DEFAULT_SETTINGS_LIST;
    } catch {
      return DEFAULT_SETTINGS_LIST;
    }
  });

  /** 設定リストを更新し、localStorage に永続化する */
  const updateSettingsList = (newList: NotificationSettings[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newList));
    setSettingsList(newList);
  };

  return { settingsList, updateSettingsList };
}
