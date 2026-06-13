-- notification_log テーブル
-- 送信済み通知を永続化してサーバ再起動後の重複送信を防ぐ
-- Supabase ダッシュボード > SQL Editor で実行してください

CREATE TABLE IF NOT EXISTS notification_log (
  endpoint         text        NOT NULL,
  task_id          uuid        NOT NULL,
  threshold_label  text        NOT NULL,
  expires_at       timestamptz NOT NULL,
  PRIMARY KEY (endpoint, task_id, threshold_label)
);

-- サービスキーのみアクセス可能（クライアントキーからは全行アクセス不可）
ALTER TABLE notification_log ENABLE ROW LEVEL SECURITY;
