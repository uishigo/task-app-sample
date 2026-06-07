import { createClient } from '@supabase/supabase-js';

// 環境変数から接続情報を取得して Supabase クライアントを初期化する
// anon キーは RLS（Row Level Security）により認証済みユーザーのデータのみアクセス可能
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
