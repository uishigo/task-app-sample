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

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

async function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: 'Unauthorized' });

  req.user = data.user;
  next();
}

const VALID_STATUSES = ['todo', 'in_progress', 'done'];
const VALID_PRIORITIES = ['high', 'medium', 'low'];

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

app.get('/api/tasks', authenticate, async (req, res) => {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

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
    .eq('user_id', req.user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Task not found' });
  res.json(data);
});

app.delete('/api/tasks/:id', authenticate, async (req, res) => {
  const { id } = req.params;

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.status(204).send();
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
