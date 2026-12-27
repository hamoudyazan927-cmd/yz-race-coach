import { describe, expect, it } from 'vitest';
import type { Step } from '../../src/domain/plan';
import { activeMs, ease, pause, remainingMs, resume, skip, startTimer, tick, toCooldown } from '../../src/domain/timer';

const st = (id: string, sec: number, phase: Step['phase'] = 'main', kind: Step['kind'] = 'work'): Step => ({ kind, exerciseId: id, label: id, sec, phase, cue: '' });
const steps = [st('a', 10, 'warmup'), st('b', 20), st('r', 10, 'main', 'rest'), st('c', 40), st('d', 30, 'cooldown')];

describe('timer', () => {
  it('counts down from timestamps and moves on without drift', () => {
    let s = startTimer(steps, 0); expect(remainingMs(s, 4000)).toBe(6000);
    s = tick(s, 10_400); expect(s.index).toBe(1); expect(s.endsAt).toBe(30_000); expect(s.completed).toEqual([{ exerciseId: 'a', sec: 10 }]);
  });
  it('pause freezes, resume continues', () => { let s = pause(startTimer(steps, 0), 4000); expect(remainingMs(s, 999_999)).toBe(6000); s = resume(s, 100_000); expect(remainingMs(s, 101_000)).toBe(5000); });
  it('pause at the exact end advances first', () => { const s = pause(startTimer(steps, 0), 10_000); expect(s.index).toBe(1); expect(s.leftMs).toBe(20_000); });
  it('does not fake progress when the app was away', () => { const s = tick(startTimer(steps, 0), 600_000); expect(s.index).toBe(1); expect(s.status).toBe('paused'); expect(s.heldAway).toBe(true); expect(s.completed).toHaveLength(1); });
  it('skip records a skip and only real time', () => { const s = skip(startTimer(steps, 0), 3000); expect(s.skipped).toEqual(['a']); expect(s.completed).toEqual([]); expect(s.activeMs).toBe(3000); expect(s.status).toBe('running'); });
  it('skip while paused stays paused', () => expect(skip(pause(startTimer(steps, 0), 1000), 5000).status).toBe('paused'));
  it('rest is not activity', () => { let s = startTimer(steps, 0); for (const t of [10_000, 30_000, 40_000]) s = tick(s, t); expect(s.index).toBe(3); expect(s.activeMs).toBe(30_000); expect(activeMs(s, 45_000)).toBe(35_000); });
  it('runs to done', () => { let s = startTimer(steps, 0); for (const t of [10_000, 30_000, 40_000, 80_000, 110_000]) s = tick(s, t); expect(s.status).toBe('done'); expect(s.completed.map((c) => c.exerciseId)).toEqual(['a', 'b', 'c', 'd']); expect(tick(s, 1e9)).toBe(s); });
  it('ease shortens only what is left', () => { const s = ease(tick(startTimer(steps, 0), 10_000), 0.6); const main = s.steps.slice(2).filter((x) => x.phase === 'main').reduce((a, x) => a + x.sec, 0); expect(main).toBeLessThanOrEqual(30); expect(s.steps[1]!.sec).toBe(20); expect(s.steps.at(-1)!.sec).toBe(30); });
  it('exhaustion jumps to cool-down', () => { const s = toCooldown(tick(startTimer(steps, 0), 10_000), 12_000); expect(s.steps[s.index]!.exerciseId).toBe('d'); expect(s.skipped).toEqual(['b']); const none = toCooldown(startTimer([st('x', 30)], 0), 5000); expect(none.steps[none.index]!.exerciseId).toBe('recovery-walking'); });
  it('an empty plan is done', () => expect(startTimer([], 0).status).toBe('done'));
});
