import { useState } from 'react';
import type { Task, TaskFormData, TaskStatus } from '../types';

interface DropTarget {
  status: TaskStatus;
  insertBeforeId: number | null;
}

export function useDragAndDrop(
  tasks: Task[],
  onUpdate: (id: number, data: Partial<TaskFormData>) => Promise<void>
) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [userOrder, setUserOrder] = useState<Record<TaskStatus, number[]>>({
    todo: [], in_progress: [], done: [],
  });

  const getColumnTasks = (status: TaskStatus): Task[] => {
    const statusTasks = tasks.filter(t => t.status === status);
    const orderedIds = userOrder[status].filter(id => statusTasks.some(t => t.id === id));
    const newTasks = statusTasks.filter(t => !userOrder[status].includes(t.id));
    return [
      ...orderedIds.map(id => statusTasks.find(t => t.id === id)!),
      ...newTasks,
    ];
  };

  const handleDragStart = (id: number) => setDraggingId(id);

  const handleDragEnd = () => {
    setDraggingId(null);
    setDropTarget(null);
  };

  const handleCardDragOver = (e: React.DragEvent<HTMLDivElement>, targetId: number, status: TaskStatus) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggingId === null || draggingId === targetId) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const isTop = e.clientY < rect.top + rect.height / 2;

    if (isTop) {
      setDropTarget({ status, insertBeforeId: targetId });
    } else {
      const colTasks = getColumnTasks(status);
      const idx = colTasks.findIndex(t => t.id === targetId);
      const nextId = idx < colTasks.length - 1 ? colTasks[idx + 1].id : null;
      setDropTarget({ status, insertBeforeId: nextId });
    }
  };

  const handleColumnDragOver = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    if (draggingId === null) return;
    setDropTarget({ status, insertBeforeId: null });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    if (draggingId === null) return;

    const taskId = draggingId;
    const fromTask = tasks.find(t => t.id === taskId);
    if (!fromTask) return;

    const fromStatus = fromTask.status;
    const insertBeforeId = dropTarget?.insertBeforeId ?? null;

    setUserOrder(prev => {
      const next: Record<TaskStatus, number[]> = { ...prev };
      next[fromStatus] = prev[fromStatus].filter(id => id !== taskId);
      const baseTarget = (fromStatus === status ? next[fromStatus] : prev[status]).filter(id => id !== taskId);
      if (insertBeforeId === null) {
        next[status] = [...baseTarget, taskId];
      } else {
        const idx = baseTarget.indexOf(insertBeforeId);
        const arr = [...baseTarget];
        arr.splice(idx === -1 ? arr.length : idx, 0, taskId);
        next[status] = arr;
      }
      return next;
    });

    if (fromStatus !== status) {
      onUpdate(taskId, { status });
    }

    setDraggingId(null);
    setDropTarget(null);
  };

  return {
    draggingId,
    dropTarget,
    getColumnTasks,
    handleDragStart,
    handleDragEnd,
    handleCardDragOver,
    handleColumnDragOver,
    handleDrop,
  };
}
