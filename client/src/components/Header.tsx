import { LogOut, Bell } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';

interface Props {
  session: Session;
  onSignOut: () => void;
  /** ベルアイコンクリックで期限アラート設定モーダルを開く */
  onOpenNotificationSettings: () => void;
}

/** アプリ上部のナビゲーションバー。ログインユーザーのメールアドレスとアクションボタンを表示する */
export function Header({ session, onSignOut, onOpenNotificationSettings }: Props) {
  return (
    <header style={{
      background: '#1e293b',
      color: '#fff',
      padding: '0 24px',
      height: 56,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      <span style={{ fontWeight: 700, fontSize: 18 }}>Task App</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 13, color: '#94a3b8' }}>{session.user.email}</span>
        <button
          onClick={onOpenNotificationSettings}
          title="アラート設定"
          style={{
            display: 'flex',
            alignItems: 'center',
            background: 'none',
            border: '1px solid #475569',
            color: '#94a3b8',
            borderRadius: 8,
            padding: '4px 10px',
            cursor: 'pointer',
          }}
        >
          <Bell size={14} />
        </button>
        <button
          onClick={onSignOut}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'none',
            border: '1px solid #475569',
            color: '#94a3b8',
            borderRadius: 8,
            padding: '4px 12px',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          <LogOut size={14} />
          ログアウト
        </button>
      </div>
    </header>
  );
}
