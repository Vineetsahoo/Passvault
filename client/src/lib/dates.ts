const DAY = 86_400_000;
export const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
/** Whole days until a yyyy-mm-dd date, negative once it has passed. */
export const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(today())) / DAY);
export const formatDate = (value: string) => new Date(value.length === 10 ? `${value}T00:00` : value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const formatTime = (value: string) => new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export function expiryText(date: string) {
  const n = daysUntil(date);
  return n < 0 ? `Expired ${formatDate(date)}` : n === 0 ? 'Expires today' : n <= 60 ? `${plural(n, 'day')} left` : `Valid to ${formatDate(date)}`;
}
export function ago(value: string) {
  const minutes = Math.round((Date.now() - Date.parse(value)) / 60_000);
  return minutes < 1 ? 'just now' : minutes < 60 ? `${minutes} min ago` : minutes < 1440 ? `${Math.round(minutes / 60)} h ago` : formatDate(value);
}
