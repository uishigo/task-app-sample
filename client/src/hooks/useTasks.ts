import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { supabase } from '../supabase';
import type { Task, TaskFormData } from '../types';

const API = import.meta.env.VITE_API_URL as string;

export function useTasks(userId: string | undefined) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const addTask = async (form: TaskFormData) => {
    const payload = { ...form, due_date: form.due_date ? new Date(form.due_date).toISOString() : null };
    const { data } = await axios.post<Task>(`${API}/tasks`, payload);
    setTasks((prev) => [data, ...prev]);
  };

  const updateTask = async (id: number, form: Partial<TaskFormData>) => {
    const payload = 'due_date' in form
      ? { ...form, due_date: form.due_date ? new Date(form.due_date).toISOString() : null }
      : form;
    const { data } = await axios.put<Task>(`${API}/tasks/${id}`, payload);
    setTasks((prev) => prev.map((t) => (t.id === id ? data : t)));
  };

  const deleteTask = async (id: number) => {
    await axios.delete(`${API}/tasks/${id}`);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    if (!userId) return;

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
