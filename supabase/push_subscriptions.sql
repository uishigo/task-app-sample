-- push_subscriptions テーブル
-- Supabase ダッシュボード > SQL Editor で実行してください

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id          uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint    text        NOT NULL UNIQUE,
  p256dh      text        NOT NULL,
  auth        text        NOT NULL,
  notification_settings  jsonb  NOT NULL DEFAULT '[]',
  created_at  timestamptz DEFAULT now()
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- サービスキーはRLSをバイパスするためサーバーからは全件参照可能
-- クライアント（anon/user キー）からは自分のレコードのみ操作できるよう制限
CREATE POLICY "users_own_subscriptions" ON push_subscriptions
  FOR ALL
  USING (auth.uid() = user_id);
