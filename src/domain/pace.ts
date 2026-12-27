/** Seconds per kilometre, or null when the distance is too short to mean anything (<50 m). */
export function paceSecPerKm(distanceM: number, durationSec: number): number | null {
  if (!Number.isFinite(distanceM) || !Number.isFinite(durationSec) || distanceM < 50 || durationSec <= 0) return null;
  return durationSec / (distanceM / 1000);
}
export function formatPace(secPerKm: number | null): string {
  if (secPerKm === null || !Number.isFinite(secPerKm)) return '--:--';
  const s = Math.round(secPerKm); // round first so 5:59.6 becomes 6:00 and never 5:60
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export function speedKmh(distanceM: number, durationSec: number): number | null {
  if (distanceM < 50 || durationSec <= 0) return null;
  return (distanceM / durationSec) * 3.6;
}
export function clock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}
