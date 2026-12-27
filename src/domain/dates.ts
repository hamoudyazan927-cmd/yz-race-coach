const p = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date | number = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
};
/** Local calendar arithmetic; safe across daylight-saving changes. */
export const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return dateKey(new Date(y, m - 1, d + n, 12));
};
export const daysBetween = (a: string, b: string) => {
  const u = (k: string) => { const [y, m, d] = k.split('-').map(Number) as [number, number, number]; return Date.UTC(y, m - 1, d); };
  return Math.round((u(b) - u(a)) / 86_400_000);
};
export function countdown(raceAt: string, now: number) {
  const ms = new Date(raceAt).getTime() - now;
  const left = Math.max(0, Math.floor(ms / 1000));
  return { past: ms <= 0, days: Math.floor(left / 86400), hours: Math.floor((left % 86400) / 3600), minutes: Math.floor((left % 3600) / 60), seconds: left % 60 };
}
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', o);
export const longDate = (key: string) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(key + 'T12:00'));
/** Built by hand: Intl adds invisible direction marks that scramble the order inside SVG axes. */
export const shortDate = (key: string) => { const [, m, d] = key.split('-').map(Number); return `${d}/${m}`; };
export const weekday = (key: string) => fmt({ weekday: 'long' }).format(new Date(key + 'T12:00'));
export const timeOf = (ms: number | string) => fmt({ hour: 'numeric', minute: '2-digit' }).format(new Date(ms));
