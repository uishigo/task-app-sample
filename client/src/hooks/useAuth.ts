import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import axios from 'axios';
import { supabase } from '../supabase';

/**
 * Supabase の認証状態を管理するフック。
 * - マウント時にセッションを復元し、認証変更を購読する
 * - セッション取得・変更のたびに axios のデフォルトヘッダーを同期する
 */
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 初回マウント時に既存セッションを取得する
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthHeader(data.session);
      setLoading(false);
    });

    // ログイン・ログアウト・トークン更新などの認証イベントを購読する
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthHeader(session);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  /** セッションの有無に応じて axios の Authorization ヘッダーをセット / 削除する */
  const setAuthHeader = (session: Session | null) => {
    if (session?.access_token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${session.access_token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  /** 新規ユーザー登録。エラーは呼び出し元に throw する */
  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  /** メール + パスワードでログイン。エラーは呼び出し元に throw する */
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return { session, loading, signUp, signIn, signOut };
}
