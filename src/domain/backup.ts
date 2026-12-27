import type { ActivityRecord, CheckIn, Profile, SessionRecord, Settings } from './types';

export interface Backup { app: 'yz-race-coach'; version: 1; exportedAt: string; profile: Profile | null; settings: Settings; checkins: CheckIn[]; sessions: SessionRecord[]; activities: ActivityRecord[]; checklist: string[] }
type O = Record<string, unknown>;
const obj = (v: unknown): v is O => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const nn = (v: unknown, lo: number, hi: number) => v === null || num(v, lo, hi);
const str = (v: unknown) => typeof v === 'string' && v.length <= 200;
const day = (v: unknown) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
const oneOf = (v: unknown, a: unknown[]) => a.includes(v);
const bool = (v: unknown) => typeof v === 'boolean';
const T = 1e14, S = 1e6;

export const validProfile = (v: unknown): v is Profile => obj(v) && str(v.name) && nn(v.heightCm, 80, 250) && nn(v.weightKg, 25, 350) && nn(v.age, 10, 100)
  && oneOf(v.walkCapacity, ['under10', '10to20', '20to40', 'over40']) && typeof v.raceAt === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v.raceAt) && !Number.isNaN(Date.parse(v.raceAt))
  && num(v.raceKm, 1, 100) && nn(v.cutoffMin, 10, 1440) && num(v.createdAt, 0, T);
const settings = (v: unknown) => obj(v) && oneOf(v.theme, ['system', 'light', 'dark']) && bool(v.voice) && bool(v.haptics);
const check = (v: unknown) => obj(v) && day(v.date) && num(v.fatigue, 0, 10) && num(v.soreness, 0, 10) && oneOf(v.sleep, [1, 2, 3, 4, 5]) && bool(v.jointPain) && bool(v.ill) && bool(v.redFlag) && nn(v.restingHr, 25, 220) && num(v.at, 0, T);
const effort = (v: unknown) => obj(v) && num(v.rpe, 0, 10) && oneOf(v.talk, ['easy', 'short', 'cannot']) && nn(v.hr, 25, 250) && num(v.atSec, 0, S);
const session = (v: unknown) => obj(v) && str(v.id) && day(v.date) && num(v.startedAt, 0, T) && nn(v.planDay, 1, 5) && str(v.title) && num(v.activeSec, 0, S)
  && oneOf(v.end, ['completed', 'ended-early', 'fatigue-stop', 'symptom-stop']) && Array.isArray(v.completed) && v.completed.every((c) => obj(c) && str(c.exerciseId) && num(c.sec, 0, S))
  && Array.isArray(v.skipped) && v.skipped.every(str) && Array.isArray(v.efforts) && v.efforts.every(effort) && nn(v.finalRpe, 0, 10);
const activity = (v: unknown) => obj(v) && str(v.id) && day(v.date) && num(v.startedAt, 0, T) && oneOf(v.source, ['gps', 'manual']) && num(v.distanceM, 0, S) && num(v.durationSec, 0, S)
  && [v.walkM, v.runM, v.walkSec, v.runSec].every((x) => num(x, 0, S)) && nn(v.rpe, 0, 10);

/** Throws with an Arabic message; the caller changes nothing unless the whole file is valid. */
export function parseBackup(text: string): Backup {
  let v: unknown;
  try { v = JSON.parse(text); } catch { throw new Error('الملف تالف أو ليس نسخة احتياطية.'); }
  if (!obj(v) || v.app !== 'yz-race-coach') throw new Error('هذا الملف ليس نسخة احتياطية من التطبيق.');
  if (v.version !== 1) throw new Error('النسخة من إصدار أحدث. حدّث التطبيق أولًا.');
  const ok = (v.profile === null || validProfile(v.profile)) && settings(v.settings) && Array.isArray(v.checkins) && v.checkins.every(check)
    && Array.isArray(v.sessions) && v.sessions.every(session) && Array.isArray(v.activities) && v.activities.every(activity) && Array.isArray(v.checklist) && v.checklist.every(str);
  if (!ok) throw new Error('في الملف بيانات غير صالحة. ما غيّرنا شيئًا عندك.');
  return v as unknown as Backup;
}
