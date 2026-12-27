import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ActivityRecord, CheckIn, Profile, SessionRecord, Settings } from '../domain/types';
import type { TimerState } from '../domain/timer';
import type { EffortLog } from '../domain/types';
import type { TrackState } from '../domain/gps';
import type { Backup } from '../domain/backup';

export interface LiveWorkout { id: string; date: string; startedAt: number; planDay: number | null; title: string; timer: TimerState; efforts: EffortLog[]; stopReason: 'fatigue' | null; savedAt: number }
export interface LiveTrack { id: string; date: string; startedAt: number; track: TrackState; elapsedMs: number; runningSince: number | null; savedAt: number }
interface KV { profile: Profile; settings: Settings; checklist: string[]; liveWorkout: LiveWorkout; liveTrack: LiveTrack }

interface Schema extends DBSchema {
  kv: { key: string; value: unknown };
  checkins: { key: string; value: CheckIn };
  sessions: { key: string; value: SessionRecord };
  activities: { key: string; value: ActivityRecord };
}
export const DEFAULT_SETTINGS: Settings = { theme: 'system', voice: true, haptics: true };
let dbp: Promise<IDBPDatabase<Schema>> | null = null;
const db = () => (dbp ??= openDB<Schema>('yz-race-coach', 1, {
  upgrade(d) {
    d.createObjectStore('kv');
    d.createObjectStore('checkins', { keyPath: 'date' });
    d.createObjectStore('sessions', { keyPath: 'id' });
    d.createObjectStore('activities', { keyPath: 'id' });
  },
}));
export async function closeDb() { if (dbp) (await dbp).close(); dbp = null; }

export const getKV = async <K extends keyof KV>(k: K) => (await (await db()).get('kv', k)) as KV[K] | undefined;
export const setKV = async <K extends keyof KV>(k: K, v: KV[K]) => { await (await db()).put('kv', v, k); };
export const delKV = async (k: keyof KV) => { await (await db()).delete('kv', k); };
export const putCheckIn = async (c: CheckIn) => { await (await db()).put('checkins', c); };
export const putSession = async (s: SessionRecord) => { await (await db()).put('sessions', s); };
export const putActivity = async (a: ActivityRecord) => { await (await db()).put('activities', a); };
export const deleteSession = async (id: string) => { await (await db()).delete('sessions', id); };
export const deleteActivity = async (id: string) => { await (await db()).delete('activities', id); };

export interface AllData { profile: Profile | null; settings: Settings; checklist: string[]; checkins: CheckIn[]; sessions: SessionRecord[]; activities: ActivityRecord[] }
export async function loadAll(): Promise<AllData> {
  const d = await db();
  const [profile, settings, checklist, checkins, sessions, activities] = await Promise.all([
    getKV('profile'), getKV('settings'), getKV('checklist'), d.getAll('checkins'), d.getAll('sessions'), d.getAll('activities')]);
  return { profile: profile ?? null, settings: { ...DEFAULT_SETTINGS, ...settings }, checklist: checklist ?? [], checkins,
    sessions: sessions.sort((a, b) => b.startedAt - a.startedAt), activities: activities.sort((a, b) => b.startedAt - a.startedAt) };
}
export async function exportBackup(): Promise<Backup> {
  return { app: 'yz-race-coach', version: 1, exportedAt: new Date().toISOString(), ...(await loadAll()) };
}
/** Replaces everything in a single transaction: either all of it lands or none of it does. */
export async function restoreBackup(b: Backup) {
  const tx = (await db()).transaction(['kv', 'checkins', 'sessions', 'activities'], 'readwrite');
  const kv = tx.objectStore('kv');
  await Promise.all([
    kv.clear(), tx.objectStore('checkins').clear(), tx.objectStore('sessions').clear(), tx.objectStore('activities').clear(),
    ...(b.profile ? [kv.put(b.profile, 'profile')] : []), kv.put(b.settings, 'settings'), kv.put(b.checklist, 'checklist'),
    ...b.checkins.map((x) => tx.objectStore('checkins').put(x)), ...b.sessions.map((x) => tx.objectStore('sessions').put(x)), ...b.activities.map((x) => tx.objectStore('activities').put(x)),
    tx.done]);
}
export async function wipe() {
  const tx = (await db()).transaction(['kv', 'checkins', 'sessions', 'activities'], 'readwrite');
  await Promise.all([tx.objectStore('kv').clear(), tx.objectStore('checkins').clear(), tx.objectStore('sessions').clear(), tx.objectStore('activities').clear(), tx.done]);
}
