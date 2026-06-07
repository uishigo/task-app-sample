import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useForm } from '../hooks/useForm';
import { formLabel, formInput } from '../styles';

type Mode = 'login' | 'signup' | 'forgot';

const initial = { email: '', password: '' };

/**
 * ログイン / 新規登録 / パスワード再設定申請 の切り替えができる認証フォーム。
 * mode ステートで表示内容と送信処理を切り替える。
 */
export function AuthForm() {
  const { signIn, signUp, resetPassword } = useAuth();
  const { values, handleChange } = useForm(initial);
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUp(values.email, values.password);
      } else if (mode === 'login') {
        await signIn(values.email, values.password);
      } else {
        await resetPassword(values.email);
        setResetSent(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '処理に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setResetSent(false);
  };

  const titles: Record<Mode, string> = {
    login: 'ログイン',
    signup: '新規登録',
    forgot: 'パスワード再設定',
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
      <div style={{ background: '#fff', borderRadius: 12, padding: 40, width: 360, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, textAlign: 'center' }}>
          Task App
        </h1>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: '#334155' }}>
          {titles[mode]}
        </h2>

        {resetSent ? (
          <div>
            <p style={{ color: '#16a34a', fontSize: 14, marginBottom: 20, lineHeight: 1.6 }}>
              再設定メールを送信しました。<br />
              メールのリンクをクリックしてパスワードを変更してください。
            </p>
            <button onClick={() => switchMode('login')} style={btnStyle}>
              ログインに戻る
            </button>
          </div>
        ) : (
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
            {mode !== 'forgot' && (
              <div style={{ marginBottom: mode === 'login' ? 8 : 20 }}>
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
            )}
            {mode === 'login' && (
              <div style={{ marginBottom: 20, textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  style={linkBtnStyle}
                >
                  パスワードを忘れた場合
                </button>
              </div>
            )}
            {mode === 'forgot' && (
              <p style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>
                登録したメールアドレスに再設定用のリンクを送ります。
              </p>
            )}
            {error && (
              <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</p>
            )}
            <button type="submit" disabled={loading} style={btnStyle}>
              {loading ? '処理中...' : mode === 'signup' ? '登録する' : mode === 'forgot' ? '再設定メールを送る' : 'ログイン'}
            </button>
          </form>
        )}

        {!resetSent && (
          <p style={{ marginTop: 16, textAlign: 'center', fontSize: 13, color: '#64748b' }}>
            {mode === 'signup' ? 'アカウントをお持ちの方は' : 'アカウントがない方は'}{' '}
            <button
              onClick={() => switchMode(mode === 'signup' ? 'login' : 'signup')}
              style={linkBtnStyle}
            >
              {mode === 'signup' ? 'ログイン' : '新規登録'}
            </button>
            {mode === 'forgot' && (
              <>
                {' / '}
                <button onClick={() => switchMode('login')} style={linkBtnStyle}>
                  ログインに戻る
                </button>
              </>
            )}
          </p>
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

const linkBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#2563eb',
  cursor: 'pointer',
  fontSize: 13,
  padding: 0,
};
