// 開発環境では自己署名証明書を許可する（Supabase のローカル接続で必要になることがある）
if (process.env.NODE_ENV !== 'production') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const { rateLimit } = require('express-rate-limit');
const webpush = require('web-push');

const VAPID_CONFIGURED = !!(
  process.env.VAPID_EMAIL &&
  process.env.VAPID_PUBLIC_KEY &&
  process.env.VAPID_PRIVATE_KEY
);

if (VAPID_CONFIGURED) {
  webpush.setVapidDetails(
    process.env.VAPID_EMAIL,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
} else {
  console.warn('VAPID env vars not set — push notifications disabled');
}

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

/** 認証ユーザーのタスク一覧を sort_order 昇順（null は末尾）で返す */
app.get('/api/tasks', authenticate, async (req, res) => {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', req.user.id)
    .order('sort_order', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

/** タスクを新規作成する。title は必須、sort_order は同一ステータスの最大値 +1 で自動採番 */
app.post('/api/tasks', authenticate, async (req, res) => {
  const { title, description = '', status = 'todo', priority = 'medium', due_date = null } = req.body;

  const errors = validateTask({ title, description, status, priority });
  if (!title || title.trim().length === 0) errors.push('title is required');
  if (errors.length > 0) return res.status(400).json({ errors });

  // 同一ユーザー・同一ステータスの最大 sort_order を取得して +1 する
  const { data: maxRow } = await supabase
    .from('tasks')
    .select('sort_order')
    .eq('user_id', req.user.id)
    .eq('status', status)
    .not('sort_order', 'is', null)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const sort_order = maxRow?.sort_order != null ? maxRow.sort_order + 1 : 0;

  const { data, error } = await supabase
    .from('tasks')
    .insert({ title, description, status, priority, due_date, user_id: req.user.id, sort_order })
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

  const { sort_order } = req.body;

  const updates = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (status !== undefined) updates.status = status;
  if (priority !== undefined) updates.priority = priority;
  if (due_date !== undefined) updates.due_date = due_date;
  if (sort_order !== undefined) updates.sort_order = sort_order;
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

/**
 * 複数タスクの sort_order（と任意で status）を一括更新する。
 * ドラッグ＆ドロップ後の並び順永続化に使用する。
 * Body: { orders: [{id, sort_order, status?}] }
 */
app.patch('/api/tasks/reorder', authenticate, async (req, res) => {
  const { orders } = req.body;
  if (!Array.isArray(orders) || orders.length === 0) {
    return res.status(400).json({ error: 'orders must be a non-empty array' });
  }

  const timestamp = new Date().toISOString();
  const updates = orders.map(({ id, sort_order, status }) => {
    const patch = { sort_order, updated_at: timestamp };
    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return Promise.resolve({ error: { message: `invalid status: ${status}` } });
      }
      patch.status = status;
    }
    return supabase
      .from('tasks')
      .update(patch)
      .eq('id', id)
      .eq('user_id', req.user.id);
  });

  const results = await Promise.all(updates);
  const failed = results.find(r => r.error);
  if (failed) return res.status(500).json({ error: failed.error.message });
  res.status(204).send();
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

// ─── Web Push ───────────────────────────────────────────────────────────────

app.get('/api/push/vapid-public-key', (req, res) => {
  if (!VAPID_CONFIGURED) return res.status(503).json({ error: 'Push notifications not configured' });
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

/** 購読を登録（または通知設定を更新）する */
app.post('/api/push/subscribe', authenticate, async (req, res) => {
  if (!VAPID_CONFIGURED) return res.status(503).json({ error: 'Push notifications not configured' });
  const { subscription, notificationSettings } = req.body;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return res.status(400).json({ error: 'Invalid subscription' });
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({
      user_id: req.user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      notification_settings: notificationSettings ?? [],
    }, { onConflict: 'endpoint' });

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ ok: true });
});

/** 購読を解除する */
app.delete('/api/push/unsubscribe', authenticate, async (req, res) => {
  const { endpoint } = req.body;
  if (!endpoint) return res.status(400).json({ error: 'endpoint is required' });

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', endpoint)
    .eq('user_id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });

  await supabase.from('notification_log').delete().eq('endpoint', endpoint);
  res.status(204).send();
});

// ─── 期限アラート スケジューラー ─────────────────────────────────────────────

/** NotificationSettings をミリ秒に変換する */
function toMs(setting) {
  return setting.unit === 'hours'
    ? setting.value * 3_600_000
    : setting.value * 86_400_000;
}

async function checkAndNotify() {
  if (!VAPID_CONFIGURED) return;

  const { data: subs, error: subsError } = await supabase
    .from('push_subscriptions')
    .select('*');
  if (subsError || !subs?.length) return;

  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  // 期限切れのログを削除
  await supabase.from('notification_log').delete().lt('expires_at', nowIso);

  // 全サブスクリプションの送信済みログをまとめて取得（Issue 6: DB永続化）
  const endpoints = subs.map(s => s.endpoint);
  const { data: logEntries } = await supabase
    .from('notification_log')
    .select('endpoint, task_id, threshold_label')
    .in('endpoint', endpoints);
  const sentSet = new Set(
    (logEntries ?? []).map(e => `${e.endpoint}:${e.task_id}:${e.threshold_label}`)
  );

  // 全ユーザーのタスクをまとめて取得（Issue 5: N+1解消）
  const userIds = [...new Set(subs.map(s => s.user_id))];
  const { data: allTasks } = await supabase
    .from('tasks')
    .select('id, title, due_date, user_id')
    .in('user_id', userIds)
    .neq('status', 'done')
    .not('due_date', 'is', null);

  const tasksByUser = {};
  for (const task of (allTasks ?? [])) {
    (tasksByUser[task.user_id] ??= []).push(task);
  }

  for (const sub of subs) {
    const settings = sub.notification_settings;
    if (!Array.isArray(settings) || settings.length === 0) continue;

    const tasks = tasksByUser[sub.user_id] ?? [];
    if (!tasks.length) continue;

    const sorted = [...settings].sort((a, b) => toMs(a) - toMs(b));

    for (const task of tasks) {
      const diff = new Date(task.due_date).getTime() - now;

      for (let i = 0; i < sorted.length; i++) {
        const thresholdMs = toMs(sorted[i]);
        const prevMs = i > 0 ? toMs(sorted[i - 1]) : 0;
        if (diff <= prevMs || diff > thresholdMs) continue;

        const label = sorted[i].unit === 'hours'
          ? `${sorted[i].value}時間以内`
          : `${sorted[i].value}日以内`;
        const cacheKey = `${sub.endpoint}:${task.id}:${label}`;
        if (sentSet.has(cacheKey)) continue;

        const pushSub = {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        };

        try {
          await webpush.sendNotification(pushSub, JSON.stringify({
            title: `期限アラート（${label}）`,
            body: task.title,
            tag: `task-${task.id}-${label}`,
          }));
          await supabase.from('notification_log').upsert({
            endpoint: sub.endpoint,
            task_id: task.id,
            threshold_label: label,
            expires_at: new Date(now + (thresholdMs - prevMs)).toISOString(),
          }, { onConflict: 'endpoint,task_id,threshold_label' });
          sentSet.add(cacheKey);
        } catch (err) {
          // 410 Gone / 404 は購読が無効になったことを示すので削除する
          if (err.statusCode === 410 || err.statusCode === 404) {
            await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
            await supabase.from('notification_log').delete().eq('endpoint', sub.endpoint);
          } else {
            console.error('Push send error:', err.message);
          }
        }
      }
    }
  }
}

// 2 分おきにチェック。起動時にも即実行する。
if (VAPID_CONFIGURED) {
  const NOTIFY_INTERVAL_MS = 2 * 60 * 1000;
  setInterval(checkAndNotify, NOTIFY_INTERVAL_MS);
  checkAndNotify();
}

// ─── サーバー起動 ─────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
