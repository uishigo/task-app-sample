import { useState } from 'react';
import type { Task, TaskFormData, TaskStatus } from '../types';

/** ドロップ先のカラムと挿入位置を表す */
interface DropTarget {
  status: TaskStatus;
  /** この ID のカードの直前に挿入する。null の場合はカラムの末尾 */
  insertBeforeId: number | null;
}

/**
 * カンバンボードのドラッグ＆ドロップ操作を管理するフック。
 * - ドラッグ中のカード ID と挿入位置をステートで保持する
 * - userOrder でクライアント側の並び順を管理し、サーバーには status 変更のみ送信する
 *   （並び順はサーバーに永続化せず、リロードでデフォルト順に戻る）
 */
export function useDragAndDrop(
  tasks: Task[],
  onUpdate: (id: number, data: Partial<TaskFormData>) => Promise<void>
) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  /** ステータスごとのカード ID の並び順。ユーザー操作によってのみ更新される */
  const [userOrder, setUserOrder] = useState<Record<TaskStatus, number[]>>({
    todo: [], in_progress: [], done: [],
  });

  /**
   * 指定ステータスのカードを userOrder に従った順で返す。
   * userOrder に含まれないカード（新規追加分など）は末尾に追加される。
   */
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

  /**
   * カード上でドラッグ中に呼ばれる。
   * マウスの Y 座標がカードの上半分か下半分かで insertBeforeId を決定し、
   * ドロップインジケーター（青いライン）の位置を更新する。
   */
  const handleCardDragOver = (e: React.DragEvent<HTMLDivElement>, targetId: number, status: TaskStatus) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggingId === null || draggingId === targetId) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const isTop = e.clientY < rect.top + rect.height / 2;

    if (isTop) {
      setDropTarget({ status, insertBeforeId: targetId });
    } else {
      // カードの下半分 → 次のカードの前、または末尾に挿入
      const colTasks = getColumnTasks(status);
      const idx = colTasks.findIndex(t => t.id === targetId);
      const nextId = idx < colTasks.length - 1 ? colTasks[idx + 1].id : null;
      setDropTarget({ status, insertBeforeId: nextId });
    }
  };

  /** カラムの空き領域上でドラッグ中に呼ばれる。末尾挿入（insertBeforeId: null）にする */
  const handleColumnDragOver = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    if (draggingId === null) return;
    setDropTarget({ status, insertBeforeId: null });
  };

  /**
   * ドロップ確定時の処理。
   * 1. userOrder を更新してクライアント側の並び順を変える
   * 2. ステータスが変わった場合のみ onUpdate（API 呼び出し）を行う
   */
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
      // 元カラムからドラッグ対象を除去する
      next[fromStatus] = prev[fromStatus].filter(id => id !== taskId);
      // 同一カラム内移動の場合は既に除去済みの配列を使う（二重挿入防止）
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
