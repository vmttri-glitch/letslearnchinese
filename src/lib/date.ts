const pad = (n: number) => String(n).padStart(2, '0');
/** Local calendar day as yyyy-MM-dd (toISOString would shift to UTC). */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
};
export const weekStart = (d = new Date()) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};
export const viDay = (key: string) => {
  const [y, m, d] = key.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};
