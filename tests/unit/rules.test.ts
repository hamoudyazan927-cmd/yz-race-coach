import { describe, expect, it } from 'vitest';
import { decideFor } from '../../src/domain/engine';
import { outcome, skip, startTimer, tick } from '../../src/domain/timer';
import { inRange, parseNum } from '../../src/domain/input';
import { shortDate } from '../../src/domain/dates';
import { CLIPS, draw } from '../../src/ui/rig';
import { EXERCISES } from '../../src/domain/exercises';
import type { CheckIn, SessionRecord } from '../../src/domain/types';
import type { Step } from '../../src/domain/plan';

const D = '2026-12-27', c = (o: Partial<CheckIn> = {}): CheckIn => ({ date: D, fatigue: 1, soreness: 1, sleep: 4, jointPain: false, ill: false, redFlag: false, restingHr: null, at: 1000, ...o });
const s = (o: Partial<SessionRecord> = {}): SessionRecord => ({ id: 'x', date: D, startedAt: 2000, planDay: 1, title: '', activeSec: 1, end: 'completed', completed: [], skipped: [], efforts: [], finalRpe: null, ...o });

describe('which history matters today', () => {
  it('a symptom stop blocks even with a check-in from earlier today', () => expect(decideFor(D, [c()], [s({ end: 'symptom-stop' })])).toMatchObject({ check: null, decision: { mode: 'stop' } }));
  it('a check-in after the stop allows recovery only', () => expect(decideFor(D, [c({ at: 9000 })], [s({ end: 'symptom-stop' })]).decision.mode).toBe('recovery'));
  it('a symptom stop cannot be hidden by a newer session, and expires after a week', () => {
    const stop = s({ end: 'symptom-stop', date: '2026-12-24', startedAt: 1, activeSec: 0 }); expect(decideFor(D, [c()], [stop, s({ date: '2026-12-26' })]).decision.mode).toBe('recovery');
    expect(decideFor(D, [c()], [s({ end: 'symptom-stop', date: '2026-12-19', startedAt: 1 })]).decision.mode).toBe('planned');
  });
  it('a completed session today does not change today; a fatigue stop does', () => { expect(decideFor(D, [c()], [s({ finalRpe: 9 })]).decision.mode).toBe('planned'); expect(decideFor(D, [c()], [s({ end: 'fatigue-stop' })]).decision.mode).toBe('recovery'); });
  it('hard sessions are forgotten after two days', () => { expect(decideFor(D, [c()], [s({ date: '2026-12-25', finalRpe: 9 })]).decision.mode).toBe('recovery'); expect(decideFor(D, [c()], [s({ date: '2026-12-24', finalRpe: 9 })]).decision.mode).toBe('planned'); });
});
describe('session outcome', () => {
  const st: Step[] = [1, 2, 3].map((i) => ({ kind: 'work', exerciseId: String(i), label: '', sec: 10, phase: 'main', cue: '' }));
  it('skipping everything is not a completed session', () => { let t = startTimer(st, 0); for (let i = 0; i < 3; i++) t = skip(t, 100); expect(t.status).toBe('done'); expect(outcome(t)).toBe('ended-early'); });
  it('doing it is', () => { let t = startTimer(st, 0); for (const n of [10_000, 20_000, 30_000]) t = tick(t, n); expect(outcome(t)).toBe('completed'); });
});
describe('input', () => {
  it('reads both digit sets', () => { expect(parseNum('٨٢٫٥')).toBe(82.5); expect(parseNum('82,5')).toBe(82.5); expect(parseNum(' 171 ')).toBe(171); expect(parseNum('')).toBeNull(); expect(parseNum('1.2.3')).toBeNaN(); expect(parseNum('-5')).toBeNaN(); });
  it('range check rejects NaN and null', () => { expect(inRange(NaN, 0, 9)).toBe(false); expect(inRange(null, 0, 9)).toBe(false); expect(inRange(9, 0, 9)).toBe(true); });
  it('axis dates contain no hidden characters', () => expect(shortDate('2026-12-07')).toBe('7/12'));
});
describe('animations', () => {
  it('every exercise has its own clip, always finite and above the floor', () => {
    for (const e of EXERCISES) { expect(CLIPS[e.id], e.id).toBeTruthy(); for (let i = 0; i < 40; i++) { const d = draw(e.id, i / 40); for (const p of [d.head, d.neck, d.pelvis, ...d.near.leg, ...d.near.foot, ...d.near.arm, ...d.far.leg, ...d.far.foot, ...d.far.arm]) { expect(Number.isFinite(p[0]) && Number.isFinite(p[1]), e.id).toBe(true); expect(p[1], `${e.id}@${i}`).toBeLessThanOrEqual(182); } } }
  });
  it('loops without a jump', () => { for (const id of Object.keys(CLIPS)) { const a = draw(id, 0.9999), b = draw(id, 0); expect(Math.hypot(a.pelvis[0] - b.pelvis[0], a.pelvis[1] - b.pelvis[1]), id).toBeLessThan(0.5); } });
});
