import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useForm } from '../hooks/useForm';
import { formLabel, formInput } from '../styles';

const initial = { email: '', password: '' };

/**
 * ログイン / 新規登録の切り替えができる認証フォーム。
 * isSignUp フラグで表示内容と送信処理を切り替える。
 */
export function AuthForm() {
  const { signIn, signUp } = useAuth();
  const { values, handleChange } = useForm(initial);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isSignUp) {
        await signUp(values.email, values.password);
      } else {
        await signIn(values.email, values.password);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '認証に失敗しました');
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
          {isSignUp ? '新規登録' : 'ログイン'}
        </h2>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={formLabel}>メールアドレス</label>
            <input
              type="email"
              name="email"
              value={values.email}
              onChange={handleChange}
              required
              style={formInput}
            />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={formLabel}>パスワード</label>
            <input
              type="password"
              name="password"
              value={values.password}
              onChange={handleChange}
              required
              minLength={6}
              style={formInput}
            />
          </div>
          {error && (
            <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</p>
          )}
          <button type="submit" disabled={loading} style={btnStyle}>
            {loading ? '処理中...' : isSignUp ? '登録する' : 'ログイン'}
          </button>
        </form>
        <p style={{ marginTop: 16, textAlign: 'center', fontSize: 13, color: '#64748b' }}>
          {isSignUp ? 'アカウントをお持ちの方は' : 'アカウントがない方は'}{' '}
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: 13, padding: 0 }}
          >
            {isSignUp ? 'ログイン' : '新規登録'}
          </button>
        </p>
      </div>
    </div>
  );
}


// ログイン・登録ボタン共通スタイル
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
