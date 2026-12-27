import type { ActivityRecord, CheckIn, SessionRecord } from './types';
import { addDays } from './dates';
import { speedKmh } from './pace';

export interface DayPoint { date: string; minutes: number; km: number; fatigue: number | null }
export function daily(sessions: SessionRecord[], acts: ActivityRecord[], checks: CheckIn[], today: string, days: number): DayPoint[] {
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    const sec = sessions.filter((s) => s.date === date).reduce((a, s) => a + s.activeSec, 0) + acts.filter((a) => a.date === date).reduce((a, x) => a + x.durationSec, 0);
    const m = acts.filter((a) => a.date === date).reduce((a, x) => a + x.distanceM, 0);
    return { date, minutes: Math.round(sec / 6) / 10, km: Math.round(m / 10) / 100, fatigue: checks.find((c) => c.date === date)?.fatigue ?? null };
  });
}
export function totals(sessions: SessionRecord[], acts: ActivityRecord[]) {
  return {
    minutes: Math.round((sessions.reduce((a, s) => a + s.activeSec, 0) + acts.reduce((a, x) => a + x.durationSec, 0)) / 60),
    km: acts.reduce((a, x) => a + x.distanceM, 0) / 1000,
    exercises: sessions.reduce((a, s) => a + s.completed.length, 0),
    sessions: sessions.length + acts.length,
  };
}
export const speedSeries = (acts: ActivityRecord[]) =>
  [...acts].sort((a, b) => a.startedAt - b.startedAt).flatMap((a) => { const v = speedKmh(a.distanceM, a.durationSec); return v === null ? [] : [{ date: a.date, id: a.id, kmh: Math.round(v * 10) / 10 }]; });
export function exerciseCounts(sessions: SessionRecord[]) {
  const m = new Map<string, number>();
  sessions.forEach((s) => s.completed.forEach((c) => m.set(c.exerciseId, (m.get(c.exerciseId) ?? 0) + 1)));
  return [...m].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count);
}
/** Plan days with a session that reached its end. Days stopped early do not count as complete. */
export const doneDays = (sessions: SessionRecord[], plan: { day: number; date: string }[]) =>
  plan.filter((d) => sessions.some((s) => s.planDay === d.day && s.date === d.date && s.end === 'completed')).map((d) => d.day);
