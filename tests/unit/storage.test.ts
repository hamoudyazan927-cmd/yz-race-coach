import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { closeDb, exportBackup, getKV, loadAll, putActivity, putCheckIn, putSession, restoreBackup, setKV, wipe } from '../../src/storage/db';
import { parseBackup } from '../../src/domain/backup';
import { startTimer } from '../../src/domain/timer';
import type { Profile } from '../../src/domain/types';

const profile: Profile = { name: 'تجربة', heightCm: 170, weightKg: 80, age: null, walkCapacity: '10to20', raceAt: '2027-01-01T06:00', raceKm: 10, cutoffMin: null, createdAt: 1 };
const fill = async () => {
  await setKV('profile', profile); await setKV('checklist', ['shoes']);
  await putCheckIn({ date: '2026-12-27', fatigue: 3, soreness: 2, sleep: 4, jointPain: false, ill: false, redFlag: false, restingHr: 62, at: 5 });
  await putSession({ id: 's1', date: '2026-12-27', startedAt: 5, planDay: 1, title: 'x', activeSec: 300, end: 'completed', completed: [{ exerciseId: 'side-steps', sec: 30 }], skipped: [], efforts: [{ rpe: 4, talk: 'easy', hr: null, atSec: 60 }], finalRpe: 4 });
  await putActivity({ id: 'a1', date: '2026-12-27', startedAt: 6, source: 'gps', distanceM: 1500, durationSec: 1000, walkM: 1500, runM: 0, walkSec: 1000, runSec: 0, rpe: null });
};
beforeEach(wipe);

describe('storage', () => {
  it('survives closing the database', async () => { await fill(); await closeDb(); const d = await loadAll(); expect(d.profile).toEqual(profile); expect(d.sessions).toHaveLength(1); expect(d.activities[0]!.distanceM).toBe(1500); expect(d.checkins[0]!.restingHr).toBe(62); });
  it('restores an unfinished workout', async () => { const timer = startTimer([{ kind: 'work', exerciseId: 'a', label: 'a', sec: 5, phase: 'main', cue: '' }], 0); await setKV('liveWorkout', { id: 'l', date: '2026-12-27', startedAt: 0, planDay: 1, title: 't', timer, efforts: [], stopReason: null, savedAt: 0 }); await closeDb(); expect((await getKV('liveWorkout'))!.timer).toEqual(timer); });
  it('one check-in per day', async () => { await fill(); await putCheckIn({ date: '2026-12-27', fatigue: 9, soreness: 2, sleep: 4, jointPain: false, ill: false, redFlag: false, restingHr: null, at: 9 }); const d = await loadAll(); expect(d.checkins).toHaveLength(1); expect(d.checkins[0]!.fatigue).toBe(9); });
  it('backup round trip', async () => { await fill(); const before = await loadAll(); const text = JSON.stringify(await exportBackup()); await wipe(); expect((await loadAll()).profile).toBeNull(); await restoreBackup(parseBackup(text)); expect(await loadAll()).toEqual(before); });
  it('rejects damaged files', async () => {
    await fill(); const b = await exportBackup();
    expect(() => parseBackup('{oops')).toThrow(); expect(() => parseBackup('{}')).toThrow(); expect(() => parseBackup(JSON.stringify({ ...b, version: 2 }))).toThrow();
    expect(() => parseBackup(JSON.stringify({ ...b, activities: [{ ...b.activities[0], distanceM: -5 }] }))).toThrow(); expect(() => parseBackup(JSON.stringify({ ...b, checkins: [{ ...b.checkins[0], fatigue: 40 }] }))).toThrow();
    expect((await loadAll()).sessions).toHaveLength(1);
  });
});
