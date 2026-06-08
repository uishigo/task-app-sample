import { useState, useCallback, useEffect } from 'react';
import axios from 'axios';
import type { NotificationSettings } from '../types';

const API_URL = import.meta.env.VITE_API_URL as string;

/** VAPID 公開鍵（URL-safe Base64）を Uint8Array に変換する */
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
}

/**
 * Web Push 購読を管理するフック。
 * - ブラウザ／Service Worker の対応チェック
 * - 購読・解除
 * - 通知設定変更時にサーバー側の設定を同期
 */
export function usePushNotification(settingsList: NotificationSettings[]) {
  const [isSupported] = useState(() => 'serviceWorker' in navigator && 'PushManager' in window);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 既存の購読状態を確認
  useEffect(() => {
    if (!isSupported) return;
    navigator.serviceWorker.ready.then(reg => {
      reg.pushManager.getSubscription().then(sub => {
        setIsSubscribed(!!sub);
      });
    });
  }, [isSupported]);

  const subscribe = useCallback(async () => {
    if (!isSupported) return;
    setIsLoading(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setError('通知の許可が得られませんでした');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const { data } = await axios.get<{ publicKey: string }>(`${API_URL}/push/vapid-public-key`);
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.publicKey),
      });
      await axios.post(`${API_URL}/push/subscribe`, {
        subscription: subscription.toJSON(),
        notificationSettings: settingsList,
      });
      setIsSubscribed(true);
    } catch (err) {
      setError('通知の購読に失敗しました');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, settingsList]);

  const unsubscribe = useCallback(async () => {
    if (!isSupported) return;
    setIsLoading(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();
      if (subscription) {
        await axios.delete(`${API_URL}/push/unsubscribe`, {
          data: { endpoint: subscription.endpoint },
        });
        await subscription.unsubscribe();
      }
      setIsSubscribed(false);
    } catch (err) {
      setError('通知の解除に失敗しました');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [isSupported]);

  /** 通知設定変更時にサーバー側の設定を同期する */
  const syncSettings = useCallback(async (newSettingsList: NotificationSettings[]) => {
    if (!isSupported || !isSubscribed) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();
      if (!subscription) return;
      await axios.post(`${API_URL}/push/subscribe`, {
        subscription: subscription.toJSON(),
        notificationSettings: newSettingsList,
      });
    } catch (err) {
      console.error('通知設定の同期に失敗:', err);
    }
  }, [isSupported, isSubscribed]);

  return { isSupported, isSubscribed, isLoading, error, subscribe, unsubscribe, syncSettings };
}
