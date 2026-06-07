import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { formLabel, formInput } from '../styles';

/**
 * パスワードリセットメールのリンクから戻った際に表示するフォーム。
 * 新しいパスワードを入力して updatePassword を呼び出す。
 */
export function ResetPasswordForm() {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('パスワードが一致しません');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await updatePassword(password);
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'パスワードの更新に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
      <div style={{ background: '#fff', borderRadius: 12, padding: 40, width: 360, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, textAlign: 'center' }}>
          Task App
        </h1>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: '#334155' }}>
          新しいパスワードを設定
        </h2>

        {done ? (
          <p style={{ color: '#16a34a', fontSize: 14, lineHeight: 1.6 }}>
            パスワードを変更しました。このままアプリをご利用いただけます。
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={formLabel}>新しいパスワード</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
                style={formInput}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={formLabel}>パスワード（確認）</label>
              <input
                type="password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
                minLength={6}
                style={formInput}
              />
            </div>
            {error && (
              <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</p>
            )}
            <button type="submit" disabled={loading} style={btnStyle}>
              {loading ? '処理中...' : 'パスワードを変更する'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 0',
  background: '#2563eb',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  fontSize: 15,
  fontWeight: 600,
  cursor: 'pointer',
};
