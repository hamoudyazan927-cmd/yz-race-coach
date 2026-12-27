import { describe, expect, it } from 'vitest';
import { clock, formatPace, paceSecPerKm, speedKmh } from '../../src/domain/pace';
import { addFix, breakTrack, emptyTrack, haversineM, type Fix } from '../../src/domain/gps';
import { decide, hrZones, liveDecision, usualRestingHr } from '../../src/domain/engine';
import { adapt, buildPlan, capacityOptions, cutMain, planMinutes, planStatus } from '../../src/domain/plan';
import { EXERCISES, byId } from '../../src/domain/exercises';
import { checkCutoff } from '../../src/domain/race';
import { addDays, countdown, dateKey, daysBetween } from '../../src/domain/dates';
import { daily, doneDays, speedSeries, totals } from '../../src/domain/analytics';
import type { ActivityRecord, CheckIn, SessionRecord } from '../../src/domain/types';

const check = (o: Partial<CheckIn> = {}): CheckIn => ({ date: '2026-12-27', fatigue: 2, soreness: 1, sleep: 4, jointPain: false, ill: false, redFlag: false, restingHr: null, at: 1, ...o });
const sess = (o: Partial<SessionRecord> = {}): SessionRecord => ({ id: 's', date: '2026-12-27', startedAt: 1, planDay: 1, title: 't', activeSec: 600, end: 'completed', completed: [], skipped: [], efforts: [], finalRpe: 3, ...o });
const act = (o: Partial<ActivityRecord> = {}): ActivityRecord => ({ id: 'a', date: '2026-12-27', startedAt: 1, source: 'manual', distanceM: 2000, durationSec: 1440, walkM: 2000, runM: 0, walkSec: 1440, runSec: 0, rpe: 3, ...o });
const sum = (s: { sec: number }[]) => s.reduce((a, x) => a + x.sec, 0);

describe('pace', () => {
  it('computes minutes per kilometre', () => {
    expect(formatPace(paceSecPerKm(10_000, 3600))).toBe('6:00');
    expect(formatPace(paceSecPerKm(2500, 1875))).toBe('12:30');
    expect(formatPace(paceSecPerKm(1000, 754.4))).toBe('12:34');
  });
  it('never prints 60 seconds', () => { expect(formatPace(359.6)).toBe('6:00'); expect(formatPace(719.5)).toBe('12:00'); });
  it('refuses meaningless input', () => {
    for (const [d, t] of [[0, 60], [49, 60], [1000, 0], [NaN, 60], [1000, Infinity]] as const) expect(paceSecPerKm(d, t)).toBeNull();
    expect(formatPace(null)).toBe('--:--'); expect(speedKmh(10, 10)).toBeNull();
  });
  it('speed and pace agree', () => { const v = speedKmh(5000, 3000)!; expect(v).toBeCloseTo(6); expect(3600 / v).toBeCloseTo(paceSecPerKm(5000, 3000)!); });
  it('clock', () => { expect(clock(59.9)).toBe('0:59'); expect(clock(3661)).toBe('1:01:01'); expect(clock(-5)).toBe('0:00'); });
});

describe('gps', () => {
  const at = (m: number, t: number, accuracy = 5): Fix => ({ lat: 24.7 + m / 111_195, lon: 46.7, accuracy, time: t * 1000 });
  it('haversine matches one degree of latitude', () => expect(haversineM({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(111_195, -1));
  it('measures a 1 km walk within 1%', () => {
    let s = emptyTrack(); for (let t = 0; t <= 720; t += 2) s = addFix(s, at((t / 720) * 1000, t));
    expect(Math.abs(s.distanceM - 1000)).toBeLessThan(10); expect(s.runM).toBe(0);
  });
  it('separates running from walking', () => {
    let s = emptyTrack(); let m = 0; for (let t = 0; t <= 200; t += 4) { s = addFix(s, at(m, t)); m += (t < 100 ? 1.3 : 2.8) * 4; }
    expect(s.walkM).toBeGreaterThan(110); expect(s.runM).toBeGreaterThan(230); expect(s.walkM + s.runM).toBeCloseTo(s.distanceM);
  });
  it('standing still with jitter adds nothing', () => { let s = emptyTrack(); for (let t = 0; t < 600; t++) s = addFix(s, at(Math.sin(t * 7) * 1.8, t)); expect(s.distanceM).toBe(0); });
  it('drops inaccurate, impossible and out-of-order fixes', () => {
    let s = addFix(emptyTrack(), at(0, 0)); s = addFix(s, at(50, 5, 80)); s = addFix(s, at(500, 6)); s = addFix(s, at(10, -3)); s = addFix(s, { lat: NaN, lon: 1, accuracy: 1, time: 1 });
    expect(s.distanceM).toBe(0); expect(s.rejected).toBe(4);
  });
  it('does not count movement across a pause or a long gap', () => {
    let s = addFix(emptyTrack(), at(0, 0)); s = breakTrack(s); s = addFix(s, at(300, 100)); expect(s.distanceM).toBe(0);
    s = addFix(s, at(500, 300)); expect(s.distanceM).toBe(0); expect(s.gapSec).toBe(200);
  });
});

describe('engine', () => {
  it('leaves the plan alone when all is well', () => expect(decide(check(), null).mode).toBe('planned'));
  it('red flags and illness stop training', () => { expect(decide(check({ redFlag: true }), null).mode).toBe('stop'); expect(decide(check({ ill: true }), null).mode).toBe('stop'); });
  it('a symptom stop blocks until a new check-in, then allows recovery only', () => {
    const l = sess({ end: 'symptom-stop' }); expect(decide(null, l).mode).toBe('stop'); expect(decide(check(), l).mode).toBe('recovery');
  });
  it('fatigue, soreness, sleep and pain soften the session', () => {
    expect(decide(check({ fatigue: 6 }), null)).toMatchObject({ mode: 'reduced', factor: 0.7 });
    expect(decide(check({ fatigue: 6, sleep: 2 }), null)).toMatchObject({ mode: 'reduced', factor: 0.5 });
    for (const c of [{ fatigue: 8 }, { soreness: 7 }, { sleep: 1 as const }, { jointPain: true }]) expect(decide(check(c), null).mode).toBe('recovery');
  });
  it('a hard last session softens the next', () => { expect(decide(check(), sess({ finalRpe: 7 })).mode).toBe('reduced'); expect(decide(check(), sess({ end: 'fatigue-stop' })).mode).toBe('recovery'); });
  it('raised resting pulse needs a baseline', () => {
    const prev = [60, 62, 61].map((h, i) => check({ date: `2026-12-2${i + 1}`, restingHr: h }));
    expect(usualRestingHr(prev, '2026-12-27')).toBe(61); expect(usualRestingHr(prev.slice(0, 1), '2026-12-27')).toBeNull();
    expect(decide(check({ restingHr: 73 }), null, 61).mode).toBe('reduced'); expect(decide(check({ restingHr: 73 }), null, null).mode).toBe('planned');
  });
  it('live effort: continue, ease, stop', () => {
    expect(liveDecision({ rpe: 4, talk: 'easy', hr: null }, null).action).toBe('continue');
    expect(liveDecision({ rpe: 5, talk: 'short', hr: null }, null).action).toBe('ease');
    expect(liveDecision({ rpe: 3, talk: 'cannot', hr: null }, null).action).toBe('ease');
    expect(liveDecision({ rpe: 9, talk: 'short', hr: null }, null).action).toBe('stop');
    expect(liveDecision({ rpe: 4, talk: 'easy', hr: 180 }, 30).action).toBe('ease');
    expect(liveDecision({ rpe: 4, talk: 'easy', hr: 180 }, null).action).toBe('continue');
  });
  it('heart-rate zones follow 220-age', () => { expect(hrZones(20)).toEqual({ max: 200, moderateLow: 100, moderateHigh: 140, vigorousHigh: 170 }); expect(hrZones(null)).toBeNull(); });
});

describe('plan', () => {
  const race = '2027-01-01T06:30';
  it('is the five days before the race', () => { const p = buildPlan({ raceAt: race, walkCapacity: '10to20' }); expect(p.map((d) => d.date)).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']); });
  it('only uses exercises cleared for the plan', () => {
    for (const c of capacityOptions) for (const d of buildPlan({ raceAt: race, walkCapacity: c })) for (const s of d.steps) { const e = byId(s.exerciseId)!; expect(e.inPlan).toBe(true); expect(['strength', 'plyo']).not.toContain(e.category); }
  });
  it('main walking stays inside the stated capacity', () => {
    const cap = { under10: 8, '10to20': 15, '20to40': 25, over40: 35 };
    for (const c of capacityOptions) for (const d of buildPlan({ raceAt: race, walkCapacity: c })) expect(sum(d.steps.filter((s) => s.phase === 'main' && s.exerciseId.endsWith('walking'))) / 60).toBeLessThanOrEqual(cap[c]);
  });
  it('invariant: no combination of answers makes a session longer than planned', () => {
    for (const c of capacityOptions) for (const d of buildPlan({ raceAt: race, walkCapacity: c }))
      for (const fatigue of [0, 5, 6, 8, 10]) for (const soreness of [0, 5, 7]) for (const sleep of [1, 2, 5] as const) for (const jointPain of [true, false]) {
        const dec = decide(check({ fatigue, soreness, sleep, jointPain }), null); expect(dec.factor).toBeLessThanOrEqual(1); expect(sum(adapt(d.steps, dec))).toBeLessThanOrEqual(sum(d.steps));
      }
  });
  it('shortening keeps warm-up and cool-down', () => {
    const s = buildPlan({ raceAt: race, walkCapacity: '20to40' })[2]!.steps, cut = cutMain(s, 0.5);
    const ph = (x: typeof s, p: string) => x.filter((y) => y.phase === p);
    expect(ph(cut, 'warmup')).toEqual(ph(s, 'warmup')); expect(ph(cut, 'cooldown')).toEqual(ph(s, 'cooldown'));
    expect(sum(ph(cut, 'main'))).toBeLessThanOrEqual(sum(ph(s, 'main')) * 0.5); expect(cutMain(s, 5)).toEqual(s);
  });
  it('stop means no session', () => expect(adapt(buildPlan({ raceAt: race, walkCapacity: 'over40' })[0]!.steps, decide(check({ redFlag: true }), null))).toEqual([]));
  it('status before, during, race, after', () => {
    const p = buildPlan({ raceAt: race, walkCapacity: '10to20' });
    expect(planStatus(p, '2026-12-20')).toEqual({ state: 'before', startsIn: 7 }); expect(planStatus(p, '2026-12-29')).toMatchObject({ state: 'active', day: { day: 3 } });
    expect(planStatus(p, '2027-01-01').state).toBe('race'); expect(planStatus(p, '2027-01-02').state).toBe('after'); expect(planMinutes(p[0]!.steps)).toBeGreaterThan(5);
  });
});

describe('library', () => {
  it('has the 17 requested exercises, complete', () => {
    expect(EXERCISES).toHaveLength(17); expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(17);
    for (const e of EXERCISES) { expect(e.how.length).toBeGreaterThan(2); expect(e.mistakes.length).toBeGreaterThan(1); expect(e.muscles.length).toBeGreaterThan(0); expect(e.alternatives.length).toBeGreaterThan(0); for (const a of e.alternatives) expect(byId(a)).toBeTruthy(); expect(!e.inPlan).toBe(!!e.why); }
  });
  it('alternatives of jumps are never jumps', () => { for (const e of EXERCISES.filter((x) => x.category === 'plyo')) for (const a of e.alternatives) expect(byId(a)!.category).not.toBe('plyo'); });
});

describe('race, dates, analytics', () => {
  it('cut-off arithmetic', () => {
    expect(checkCutoff(10, 120, [])).toMatchObject({ neededPace: 720, verdict: 'no-data', arithmeticMin: null });
    expect(checkCutoff(10, 120, [act({ distanceM: 900 })]).verdict).toBe('no-data');
    expect(checkCutoff(10, 90, [act()])).toMatchObject({ ownPace: 720, arithmeticMin: 120, verdict: 'slower-than-needed' });
    expect(checkCutoff(10, 125, [act()]).verdict).toBe('close'); expect(checkCutoff(10, 180, [act()]).verdict).toBe('faster-than-needed');
  });
  it('calendar maths over month and year ends', () => { expect(addDays('2026-12-31', 1)).toBe('2027-01-01'); expect(addDays('2028-03-01', -1)).toBe('2028-02-29'); expect(daysBetween('2026-12-27', '2027-01-01')).toBe(5); expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05'); });
  it('countdown', () => { const r = '2027-01-01T06:00', t = new Date(r).getTime(); expect(countdown(r, t - 90_061_000)).toEqual({ past: false, days: 1, hours: 1, minutes: 1, seconds: 1 }); expect(countdown(r, t + 5).past).toBe(true); });
  it('aggregates only what was logged', () => {
    const d = daily([sess()], [act()], [check()], '2026-12-27', 3); expect(d).toHaveLength(3); expect(d[0]).toMatchObject({ minutes: 0, km: 0, fatigue: null }); expect(d[2]).toMatchObject({ minutes: 34, km: 2, fatigue: 2 });
    expect(totals([sess()], [act()])).toMatchObject({ minutes: 34, km: 2, sessions: 2 }); expect(speedSeries([act()])[0]!.kmh).toBe(5);
    expect(doneDays([sess({ end: 'ended-early' })], [{ day: 1, date: '2026-12-27' }])).toEqual([]); expect(doneDays([sess()], [{ day: 1, date: '2026-12-27' }])).toEqual([1]);
  });
});
