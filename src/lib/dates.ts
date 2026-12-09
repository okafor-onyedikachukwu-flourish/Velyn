/** Days are keyed by the phone's local date, e.g. "2026-12-25", so a streak follows the learner's own midnight. */
export function dayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + days);
  return dayKey(date);
}

/** Short weekday name for a day key, e.g. "Mon". */
export function weekday(key: string): string {
  return fromKey(key).toLocaleDateString('en', { weekday: 'short' });
}
