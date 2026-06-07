import { useState } from 'react';

export function useForm<T>(initial: T) {
  const [values, setValues] = useState<T>(initial);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const reset = (next?: Partial<T>) => {
    setValues(next ? { ...initial, ...next } : initial);
  };

  return { values, setValues, handleChange, reset };
}
