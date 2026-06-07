import { useEffect, useState } from 'react';
import axios from 'axios';
import { supabase } from '../supabase';
import type { Task, TaskFormData } from '../types';

const API = import.meta.env.VITE_API_URL as string;

export function useTasks(userId: string | undefined) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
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
  };

  const addTask = async (form: TaskFormData) => {
    const { data } = await axios.post<Task>(`${API}/tasks`, form);
    setTasks((prev) => [data, ...prev]);
  };

  const updateTask = async (id: number, form: Partial<TaskFormData>) => {
    const { data } = await axios.put<Task>(`${API}/tasks/${id}`, form);
    setTasks((prev) => prev.map((t) => (t.id === id ? data : t)));
  };

  const deleteTask = async (id: number) => {
    await axios.delete(`${API}/tasks/${id}`);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    if (!userId) return;
    fetchTasks();

    const channel = supabase
      .channel('tasks')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        fetchTasks();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return { tasks, loading, error, addTask, updateTask, deleteTask };
}
