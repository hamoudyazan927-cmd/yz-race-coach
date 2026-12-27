import type { Profile, WalkCapacity } from './types';
import type { Decision } from './engine';
import { CAPACITY_MIN } from './engine';
import { addDays, dateKey, daysBetween } from './dates';

export type Phase = 'warmup' | 'main' | 'cooldown';
export interface Step { kind: 'work' | 'rest'; exerciseId: string; label: string; sec: number; phase: Phase; easy?: boolean; cue: string }
export interface PlanDay { day: number; date: string; title: string; kind: 'train' | 'recovery' | 'rest'; purpose: string; steps: Step[] }

const w = (exerciseId: string, label: string, sec: number, phase: Phase, cue: string, easy = false): Step => ({ kind: 'work', exerciseId, label, sec, phase, cue, easy });
const r = (sec: number, phase: Phase): Step => ({ kind: 'rest', exerciseId: 'recovery-walking', label: 'راحة', sec, phase, cue: 'راحة. خذ نفسًا هادئًا.' });

const warmup = (): Step[] => [
  w('marching-in-place', 'مشي في المكان', 120, 'warmup', 'ابدأ بهدوء، وحرّك ذراعيك.', true),
  w('ankle-mobility', 'مرونة الكاحل', 60, 'warmup', 'دوائر بطيئة. بدّل القدم بعد نصف المدة.', true),
  w('dynamic-warmup', 'إحماء حركي', 90, 'warmup', 'رفع ركبة خفيف مع حركة الذراعين.', true),
];
const cooldown = (): Step[] => [
  w('recovery-walking', 'مشي تهدئة', 180, 'cooldown', 'أبطئ الخطوة حتى يهدأ نفسك.', true),
  w('hip-mobility', 'مرونة الورك', 60, 'cooldown', 'حركة صغيرة ومريحة، بدون ألم.', true),
];

/** Alternating 2 min comfortable / 1 min easy, totalling `minutes` (rounded down to whole blocks, at least one). */
function intervals(minutes: number): Step[] {
  const rounds = Math.max(1, Math.floor(minutes / 3));
  return Array.from({ length: rounds }, (_, i) => [
    w('interval-walking', `مشي بإيقاع مريح ${i + 1} من ${rounds}`, 120, 'main', 'خطوة نشيطة مريحة. لازم تقدر تتكلم.'),
    w('recovery-walking', 'مشي هادئ', 60, 'main', 'أبطئ الخطوة وخذ نفسك.', true),
  ]).flat();
}

function build(day: number, cap: number): Omit<PlanDay, 'date'> {
  switch (day) {
    case 1: return { day, title: 'مشي بفترات قصيرة', kind: 'train', purpose: 'تتعرف على إيقاعك المريح. ليس اختبار سرعة.', steps: [...warmup(), ...intervals(cap * 0.6), ...cooldown()] };
    case 2: return { day, title: 'استشفاء نشط', kind: 'recovery', purpose: 'حركة خفيفة تساعدك ترتاح من أمس.', steps: [
      w('recovery-walking', 'مشي هادئ', Math.round(Math.min(10, cap * 0.5) * 60), 'main', 'مشي بطيء جدًا ومريح.', true),
      w('ankle-mobility', 'مرونة الكاحل', 90, 'cooldown', 'دوائر بطيئة، وبدّل القدم بعد نصف المدة.', true),
      w('hip-mobility', 'مرونة الورك', 90, 'cooldown', 'حركة صغيرة بدون ألم.', true)] };
    case 3: return { day, title: 'أطول جلسة في الخطة', kind: 'train', purpose: 'مشي ضمن قدرتك الحالية، وليس فوقها.', steps: [
      ...warmup(), w('side-steps', 'خطوات جانبية', 45, 'main', 'خطوات صغيرة، والركبة لينة.'), r(30, 'main'), ...intervals(cap * 0.85), ...cooldown()] };
    case 4: return { day, title: 'مرونة خفيفة', kind: 'recovery', purpose: 'نخفف الحمل حتى توصل السباق مرتاحًا.', steps: [
      w('marching-in-place', 'مشي في المكان', 120, 'main', 'بهدوء تام.', true),
      w('ankle-mobility', 'مرونة الكاحل', 90, 'main', 'دوائر بطيئة، وبدّل القدم بعد نصف المدة.', true),
      w('hip-mobility', 'مرونة الورك', 90, 'main', 'حركة صغيرة بدون ألم.', true),
      w('recovery-walking', 'مشي هادئ', 180, 'cooldown', 'امشِ ببطء.', true)] };
    default: return { day, title: 'راحة وتجهيز', kind: 'rest', purpose: 'راحة قبل السباق. جهّز أغراضك ونم بدري.', steps: [
      w('ankle-mobility', 'مرونة الكاحل (اختياري)', 60, 'main', 'حركة خفيفة فقط.', true),
      w('recovery-walking', 'مشي هادئ (اختياري)', 300, 'main', 'خمس دقائق مشي بطيء.', true)] };
  }
}

/** The five calendar days before race day. */
export function buildPlan(p: Pick<Profile, 'raceAt' | 'walkCapacity'>): PlanDay[] {
  const race = dateKey(new Date(p.raceAt));
  const cap = CAPACITY_MIN[p.walkCapacity];
  return [1, 2, 3, 4, 5].map((day) => ({ ...build(day, cap), date: addDays(race, day - 6) }));
}

export const planMinutes = (steps: Step[]) => Math.round(steps.reduce((a, s) => a + s.sec, 0) / 60);

const RECOVERY_STEPS = (): Step[] => [
  w('recovery-walking', 'مشي هادئ جدًا', 300, 'main', 'امشِ ببطء، ووقف متى ما حبيت.', true),
  w('ankle-mobility', 'مرونة الكاحل', 60, 'cooldown', 'دوائر بطيئة.', true),
  w('hip-mobility', 'مرونة الورك', 60, 'cooldown', 'حركة صغيرة بدون ألم.', true),
];

/** Applies the engine's decision. The result is never longer than the planned session. */
export function adapt(steps: Step[], d: Decision): Step[] {
  if (d.mode === 'stop') return [];
  if (d.mode === 'recovery') { const rec = RECOVERY_STEPS(); return planSec(rec) <= planSec(steps) ? rec : steps.map((s) => ({ ...s, easy: true })); }
  if (d.mode === 'planned') return steps;
  return cutMain(steps, d.factor);
}
const planSec = (s: Step[]) => s.reduce((a, x) => a + x.sec, 0);

/** Shortens the main part only; warm-up and cool-down are kept because they are what makes it safe. */
export function cutMain(steps: Step[], factor: number, fromIndex = 0): Step[] {
  const f = Math.min(1, Math.max(0, factor));
  if (f === 1) return steps;
  let budget = Math.floor(steps.reduce((a, s, i) => a + (i >= fromIndex && s.phase === 'main' ? s.sec : 0), 0) * f);
  const out: Step[] = [];
  steps.forEach((s, i) => {
    if (i < fromIndex || s.phase !== 'main') { out.push(s); return; }
    if (budget < 20) return;
    const sec = Math.min(s.sec, budget);
    budget -= sec;
    out.push({ ...s, sec });
  });
  return out;
}

export type PlanStatus = { state: 'before'; startsIn: number } | { state: 'active'; day: PlanDay } | { state: 'race' } | { state: 'after' };
export function planStatus(plan: PlanDay[], today: string): PlanStatus {
  const first = plan[0] as PlanDay, race = addDays((plan[4] as PlanDay).date, 1);
  const n = daysBetween(today, first.date);
  if (n > 0) return { state: 'before', startsIn: n };
  const day = plan.find((d) => d.date === today);
  if (day) return { state: 'active', day };
  return today === race ? { state: 'race' } : { state: 'after' };
}
export const capacityOptions: WalkCapacity[] = ['under10', '10to20', '20to40', 'over40'];
