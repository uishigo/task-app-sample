import { useState } from 'react';
import type { NotificationSettings } from '../types';

const STORAGE_KEY = 'deadline_notification_settings_v2';
const DEFAULT_SETTINGS_LIST: NotificationSettings[] = [
  { unit: 'hours', value: 1 },
  { unit: 'days', value: 1 },
  { unit: 'days', value: 3 },
];

export function useNotificationSettings() {
  const [settingsList, setSettingsList] = useState<NotificationSettings[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : DEFAULT_SETTINGS_LIST;
    } catch {
      return DEFAULT_SETTINGS_LIST;
    }
  });

  const updateSettingsList = (newList: NotificationSettings[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newList));
    setSettingsList(newList);
  };

  return { settingsList, updateSettingsList };
}
