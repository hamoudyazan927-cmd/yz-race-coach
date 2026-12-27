import type { Step } from './plan';
import { cutMain } from './plan';

/**
 * Workout timer as a pure reducer based on absolute timestamps, so it stays exact when the
 * browser throttles timers and can be restored after the app is closed.
 */
export interface TimerState {
  steps: Step[];
  index: number;
  status: 'running' | 'paused' | 'done';
  /** Epoch ms when the current step ends (running only). */
  endsAt: number;
  /** Remaining ms (paused only). */
  leftMs: number;
  completed: { exerciseId: string; sec: number }[];
  skipped: string[];
  activeMs: number;
  /** True when the phone was away past a step's end: we hold instead of pretending it was done. */
  heldAway: boolean;
}
export const AWAY_MS = 8000;
const cur = (s: TimerState) => s.steps[s.index] as Step;

export function startTimer(steps: Step[], now: number): TimerState {
  if (!steps.length) return { steps, index: 0, status: 'done', endsAt: 0, leftMs: 0, completed: [], skipped: [], activeMs: 0, heldAway: false };
  return { steps, index: 0, status: 'running', endsAt: now + (steps[0] as Step).sec * 1000, leftMs: 0, completed: [], skipped: [], activeMs: 0, heldAway: false };
}
export const remainingMs = (s: TimerState, now: number) => s.status === 'running' ? Math.max(0, s.endsAt - now) : s.status === 'paused' ? s.leftMs : 0;

function record(s: TimerState, ms: number, finished: boolean): Pick<TimerState, 'completed' | 'skipped' | 'activeMs'> {
  const st = cur(s);
  if (st.kind === 'rest') return { completed: s.completed, skipped: s.skipped, activeMs: s.activeMs };
  return {
    completed: finished ? [...s.completed, { exerciseId: st.exerciseId, sec: Math.round(ms / 1000) }] : s.completed,
    skipped: finished ? s.skipped : [...s.skipped, st.exerciseId],
    activeMs: s.activeMs + ms,
  };
}
function advance(s: TimerState, startAt: number, paused: boolean): TimerState {
  const index = s.index + 1, next = s.steps[index];
  if (!next) return { ...s, status: 'done', endsAt: 0, leftMs: 0, heldAway: false };
  return paused
    ? { ...s, index, status: 'paused', endsAt: 0, leftMs: next.sec * 1000, heldAway: true }
    : { ...s, index, status: 'running', endsAt: startAt + next.sec * 1000, leftMs: 0, heldAway: false };
}
export function tick(s: TimerState, now: number): TimerState {
  if (s.status !== 'running' || now < s.endsAt) return s;
  const done = { ...s, ...record(s, cur(s).sec * 1000, true) };
  return now - s.endsAt > AWAY_MS ? advance(done, now, true) : advance(done, s.endsAt, false);
}
export function pause(s: TimerState, now: number): TimerState {
  const t = tick(s, now);
  return t.status === 'running' ? { ...t, status: 'paused', leftMs: Math.max(0, t.endsAt - now), endsAt: 0 } : t;
}
export const resume = (s: TimerState, now: number): TimerState =>
  s.status === 'paused' ? { ...s, status: 'running', endsAt: now + s.leftMs, leftMs: 0, heldAway: false } : s;

export function skip(s: TimerState, now: number): TimerState {
  if (s.status === 'done') return s;
  const spent = cur(s).sec * 1000 - remainingMs(s, now);
  const n = advance({ ...s, ...record(s, Math.max(0, spent), false) }, now, s.status === 'paused');
  return { ...n, heldAway: false };
}
/** Shorten what is left after a hard effort log. The current step is kept as it is. */
export const ease = (s: TimerState, factor: number): TimerState =>
  ({ ...s, steps: cutMain(s.steps, factor, s.index + 1).map((x, i) => (i > s.index ? { ...x, easy: true } : x)) });

/** Abandon the remaining main work and go straight to the cool-down. */
export function toCooldown(s: TimerState, now: number): TimerState {
  if (s.status === 'done' || cur(s).phase === 'cooldown') return s;
  const cool = s.steps.filter((x) => x.phase === 'cooldown');
  const steps = [...s.steps.slice(0, s.index + 1), ...(cool.length ? cool : [{ kind: 'work', exerciseId: 'recovery-walking', label: 'مشي تهدئة', sec: 120, phase: 'cooldown', easy: true, cue: 'امشِ ببطء حتى يهدأ نفسك.' } as Step])];
  return skip({ ...s, steps }, now);
}
/** Active ms including the part of the current step already done. */
export function activeMs(s: TimerState, now: number): number {
  if (s.status === 'done' || cur(s).kind === 'rest') return s.activeMs;
  return s.activeMs + cur(s).sec * 1000 - remainingMs(s, now);
}

/** A session only counts as completed when at least 60 % of its (possibly shortened) work was really done. */
export function outcome(s: TimerState): 'completed' | 'ended-early' {
  const planned = s.steps.reduce((a, x) => a + (x.kind === 'work' ? x.sec * 1000 : 0), 0);
  return planned > 0 && s.status === 'done' && s.activeMs >= planned * 0.6 ? 'completed' : 'ended-early';
}
