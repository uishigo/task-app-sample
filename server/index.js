// 開発環境では自己署名証明書を許可する（Supabase のローカル接続で必要になることがある）
if (process.env.NODE_ENV !== 'production') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const { rateLimit } = require('express-rate-limit');

const app = express();

app.use(cors({ origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

// 15 分間に 100 リクエストまでに制限するレートリミッター
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);

// サービスキーを使って Supabase に接続する（認証済みユーザーの代理操作のため）
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * 認証ミドルウェア。
 * Authorization ヘッダーの Bearer トークンを Supabase で検証し、
 * 有効な場合は req.user にユーザー情報をセットして次のハンドラーへ進む。
 */
async function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: 'Unauthorized' });

  req.user = data.user;
  next();
}

/** 許可するステータス値 */
const VALID_STATUSES = ['todo', 'in_progress', 'done'];
/** 許可する優先度値 */
const VALID_PRIORITIES = ['high', 'medium', 'low'];

/**
 * タスクのリクエストボディを検証する。
 * フィールドが存在する場合のみ検証し、部分更新（PATCH 相当）にも対応できるようにする。
 * @returns {string[]} エラーメッセージの配列。空なら検証通過
 */
function validateTask(body) {
  const errors = [];
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) errors.push('title is required');
    else if (body.title.length > 100) errors.push('title must be 100 characters or fewer');
  }
  if (body.description !== undefined && body.description.length > 1000) {
    errors.push('description must be 1000 characters or fewer');
  }
  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    errors.push('status must be todo, in_progress, or done');
  }
  if (body.priority !== undefined && !VALID_PRIORITIES.includes(body.priority)) {
    errors.push('priority must be high, medium, or low');
  }
  return errors;
}

/** 認証ユーザーのタスク一覧を作成日時の降順で返す */
app.get('/api/tasks', authenticate, async (req, res) => {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

/** タスクを新規作成する。title は必須、その他はデフォルト値あり */
app.post('/api/tasks', authenticate, async (req, res) => {
  const { title, description = '', status = 'todo', priority = 'medium', due_date = null } = req.body;

  const errors = validateTask({ title, description, status, priority });
  if (!title || title.trim().length === 0) errors.push('title is required');
  if (errors.length > 0) return res.status(400).json({ errors });

  const { data, error } = await supabase
    .from('tasks')
    .insert({ title, description, status, priority, due_date, user_id: req.user.id })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

/**
 * タスクを更新する。
 * 存在するフィールドのみを更新対象とし（部分更新）、updated_at を現在時刻に設定する。
 * 別ユーザーのタスクは .eq('user_id') で除外され、該当なしの場合は 404 を返す。
 */
app.put('/api/tasks/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const { title, description, status, priority, due_date } = req.body;

  const errors = validateTask({ title, description, status, priority });
  if (errors.length > 0) return res.status(400).json({ errors });

  const updates = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (status !== undefined) updates.status = status;
  if (priority !== undefined) updates.priority = priority;
  if (due_date !== undefined) updates.due_date = due_date;
  updates.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .eq('user_id', req.user.id) // 他ユーザーのタスクを更新できないよう制限する
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Task not found' });
  res.json(data);
});

/** タスクを削除する。204 No Content を返す */
app.delete('/api/tasks/:id', authenticate, async (req, res) => {
  const { id } = req.params;

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', req.user.id); // 他ユーザーのタスクを削除できないよう制限する

  if (error) return res.status(500).json({ error: error.message });
  res.status(204).send();
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
