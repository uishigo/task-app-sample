import { LogOut } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';

interface Props {
  session: Session;
  onSignOut: () => void;
}

export function Header({ session, onSignOut }: Props) {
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
