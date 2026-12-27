import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ActivityRecord, CheckIn, Profile, SessionRecord, Settings } from '../domain/types';
import type { Backup } from '../domain/backup';
import { validProfile } from '../domain/backup';
import * as db from '../storage/db';
import { dateKey } from '../domain/dates';
import { adapt, buildPlan, planStatus, type PlanDay, type PlanStatus, type Step } from '../domain/plan';
import { decideFor, type Decision } from '../domain/engine';
import { isNative, syncStatusBar } from '../platform/native';

export type Seed = Partial<Pick<Profile, 'name' | 'heightCm' | 'weightKg'>>;
interface Store extends db.AllData {
  today: string; hasLiveWorkout: boolean; hasLiveTrack: boolean; seed: Seed;
  saveProfile(p: Profile): Promise<void>; saveSettings(s: Settings): Promise<void>; saveCheckIn(c: CheckIn): Promise<void>;
  saveSession(s: SessionRecord): Promise<void>; saveActivity(a: ActivityRecord): Promise<void>;
  removeSession(id: string): Promise<void>; removeActivity(id: string): Promise<void>;
  saveChecklist(ids: string[]): Promise<void>; restore(b: Backup): Promise<void>; wipe(): Promise<void>; refresh(): Promise<void>;
}
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<(db.AllData & { lw: boolean; lt: boolean }) | null>(null);
  const [error, setError] = useState(false);
  const [today, setToday] = useState(dateKey());
  const [seed, setSeed] = useState<Seed>({});

  const refresh = useCallback(async () => {
    const [d, lw, lt] = await Promise.all([db.loadAll(), db.getKV('liveWorkout'), db.getKV('liveTrack')]);
    setData({ ...d, lw: !!lw, lt: !!lt });
  }, []);
  useEffect(() => {
    void (async () => {
      // The private iOS build may carry a profile.json that pre-fills onboarding. The public site has none.
      if (isNative) try { const r = await fetch('./profile.json'); const v: unknown = r.ok ? await r.json() : null; if (v && typeof v === 'object') setSeed(v as Seed); } catch { /* no seed */ }
      await refresh();
      void navigator.storage?.persist?.();
    })().catch(() => setError(true));
    const t = setInterval(() => setToday(dateKey()), 20_000);
    const vis = () => setToday(dateKey());
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [refresh]);

  const theme = data?.settings.theme ?? 'system';
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0E141B' : '#EEF1F4');
      void syncStatusBar(dark);
    };
    apply(); mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const value = useMemo<Store | null>(() => {
    if (!data) return null;
    const then = <A extends unknown[]>(f: (...a: A) => Promise<void>) => async (...a: A) => { await f(...a); await refresh(); };
    return {
      ...data, today, seed, hasLiveWorkout: data.lw, hasLiveTrack: data.lt, refresh,
      saveProfile: then(async (p) => { if (!validProfile(p)) throw new Error('invalid profile'); await db.setKV('profile', p); }),
      saveSettings: then((s) => db.setKV('settings', s)), saveCheckIn: then(db.putCheckIn), saveSession: then(db.putSession), saveActivity: then(db.putActivity),
      removeSession: then(db.deleteSession), removeActivity: then(db.deleteActivity), saveChecklist: then((c) => db.setKV('checklist', c)), restore: then(db.restoreBackup), wipe: then(db.wipe),
    };
  }, [data, today, seed, refresh]);

  if (error) return <p className="p-8 text-center">تعذّر فتح التخزين المحلي. إذا كنت في وضع التصفح الخاص، افتح التطبيق في نافذة عادية.</p>;
  if (!value) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useStore() { const s = useContext(Ctx); if (!s) throw new Error('store missing'); return s; }

export interface TodayInfo { plan: PlanDay[]; status: PlanStatus; check: CheckIn | null; decision: Decision; steps: Step[]; doneToday: boolean }
export function useToday(): TodayInfo {
  const { profile, checkins, sessions, today } = useStore();
  return useMemo(() => {
    const plan = profile ? buildPlan(profile) : [];
    const status: PlanStatus = plan.length ? planStatus(plan, today) : { state: 'after' };
    const { check, decision } = decideFor(today, checkins, sessions);
    const base = status.state === 'active' ? status.day.steps : status.state === 'before' ? (plan[1] as PlanDay).steps : [];
    const doneToday = status.state === 'active' && sessions.some((s) => s.date === today && s.planDay === status.day.day && s.end === 'completed');
    return { plan, status, check, decision, steps: adapt(base, decision), doneToday };
  }, [profile, checkins, sessions, today]);
}
