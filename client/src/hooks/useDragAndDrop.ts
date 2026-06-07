import { useState } from 'react';
import type { Task, TaskStatus } from '../types';
import type { ReorderItem } from './useTasks';

/** ドロップ先のカラムと挿入位置を表す */
interface DropTarget {
  status: TaskStatus;
  /** この ID のカードの直前に挿入する。null の場合はカラムの末尾 */
  insertBeforeId: number | null;
}

/**
 * カンバンボードのドラッグ＆ドロップ操作を管理するフック。
 * - ドラッグ中のカード ID と挿入位置をステートで保持する
 * - ドロップ時に影響するカラム全体の sort_order を再計算して onReorder に渡す
 * - ステータス変更も onReorder の orders に含めて一括送信する
 */
export function useDragAndDrop(
  tasks: Task[],
  onReorder: (orders: ReorderItem[]) => Promise<void>
) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  /** 指定ステータスのカードを sort_order 昇順（null は末尾）で返す */
  const getColumnTasks = (status: TaskStatus): Task[] =>
    tasks
      .filter((t) => t.status === status)
      .sort((a, b) => (a.sort_order ?? Infinity) - (b.sort_order ?? Infinity));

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
      const colTasks = getColumnTasks(status);
      const idx = colTasks.findIndex((t) => t.id === targetId);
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
   * 影響するカラム（移動元・移動先）の全カードに連番の sort_order を付けて
   * onReorder に渡す。ステータス変更がある場合は移動カードの orders にも含める。
   */
  const handleDrop = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    if (draggingId === null) return;

    const taskId = draggingId;
    const fromTask = tasks.find((t) => t.id === taskId);
    if (!fromTask) return;

    const fromStatus = fromTask.status;
    const statusChanged = fromStatus !== status;
    const insertBeforeId = dropTarget?.insertBeforeId ?? null;

    // 移動先カラムの新しい並び順を構築する
    const destTasks = getColumnTasks(status).filter((t) => t.id !== taskId);
    const insertIdx = insertBeforeId === null
      ? destTasks.length
      : destTasks.findIndex((t) => t.id === insertBeforeId);
    const newDest = [...destTasks];
    newDest.splice(insertIdx === -1 ? newDest.length : insertIdx, 0, fromTask);

    const orders: ReorderItem[] = [];

    // 移動先カラムの sort_order を 0 始まりの連番で設定する
    newDest.forEach((t, i) => {
      const item: ReorderItem = { id: t.id, sort_order: i };
      if (t.id === taskId && statusChanged) item.status = status;
      orders.push(item);
    });

    // ステータスが変わった場合は移動元カラムも再採番する
    if (statusChanged) {
      getColumnTasks(fromStatus)
        .filter((t) => t.id !== taskId)
        .forEach((t, i) => orders.push({ id: t.id, sort_order: i }));
    }

    onReorder(orders);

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
