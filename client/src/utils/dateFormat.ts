/** YYYY/MM/DD HH:MM 形式（TaskCard での期限表示用） */
export function formatDueDateFull(value: string): string {
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}/${month}/${day} ${hours}:${minutes}`;
}

/** M/D HH:MM 形式（DeadlineAlert でのコンパクト表示用） */
export function formatDueDateShort(value: string): string {
  const d = new Date(value);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  return `${month}/${day} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}
