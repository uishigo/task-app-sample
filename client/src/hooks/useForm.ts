import { useState } from 'react';

/**
 * 汎用フォーム状態管理フック。
 * name 属性をキーとして values オブジェクトを更新するため、
 * フォームフィールドの name と T のキーが一致している必要がある。
 */
export function useForm<T>(initial: T) {
  const [values, setValues] = useState<T>(initial);

  /** input / textarea / select の onChange に直接渡せるハンドラー */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  /**
   * フォームを初期値に戻す。
   * next を渡すと initial にマージした値でリセットする（編集フォームの初期化に使用）。
   */
  const reset = (next?: Partial<T>) => {
    setValues(next ? { ...initial, ...next } : initial);
  };

  return { values, setValues, handleChange, reset };
}
