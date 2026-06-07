import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { supabase } from '../supabase';
import type { Task, TaskFormData } from '../types';

const API = import.meta.env.VITE_API_URL as string;

/**
 * タスクの CRUD 操作と Supabase Realtime によるリアルタイム同期を管理するフック。
 * userId が変わると Realtime チャンネルを再購読してタスクを再取得する。
 */
export function useTasks(userId: string | undefined) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** サーバーから全タスクを取得してステートを上書きする */
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get<Task[]>(`${API}/tasks`);
      setTasks(data);
    } catch {
      setError('タスクの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, []);

  /** タスクを新規作成し、ローカルのリストの先頭に追加する */
  const addTask = async (form: TaskFormData) => {
    // フォームのローカル日時文字列を ISO 8601 に変換してサーバーに送る
    const payload = { ...form, due_date: form.due_date ? new Date(form.due_date).toISOString() : null };
    const { data } = await axios.post<Task>(`${API}/tasks`, payload);
    setTasks((prev) => [data, ...prev]);
  };

  /** タスクを部分更新する。due_date が含まれる場合のみ ISO 変換する */
  const updateTask = async (id: number, form: Partial<TaskFormData>) => {
    const payload = 'due_date' in form
      ? { ...form, due_date: form.due_date ? new Date(form.due_date).toISOString() : null }
      : form;
    const { data } = await axios.put<Task>(`${API}/tasks/${id}`, payload);
    setTasks((prev) => prev.map((t) => (t.id === id ? data : t)));
  };

  /** タスクを削除し、ローカルのリストからも取り除く */
  const deleteTask = async (id: number) => {
    await axios.delete(`${API}/tasks/${id}`);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    if (!userId) return;

    // tasks テーブルへの INSERT / UPDATE / DELETE を購読し、変更があれば再取得する
    // 楽観的更新は行わず、常にサーバーの値を正とする
    const channel = supabase
      .channel('tasks')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        fetchTasks();
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          fetchTasks();
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchTasks]);

  return { tasks, loading, error, addTask, updateTask, deleteTask };
}
