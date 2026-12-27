import type { CheckIn, EffortLog, SessionRecord, WalkCapacity } from './types';
import { daysBetween } from './dates';

/**
 * Training engine. Transparent rules, no scoring model and no "readiness percentage".
 * Invariant: `factor` never exceeds 1. The engine can shorten or soften a session but never adds load.
 */
export type Mode = 'planned' | 'reduced' | 'recovery' | 'stop';
export interface Decision { mode: Mode; factor: number; reasons: string[] }

export const CAPACITY_MIN: Record<WalkCapacity, number> = { under10: 8, '10to20': 15, '20to40': 25, over40: 35 };
export const CAPACITY_LABEL: Record<WalkCapacity, string> = {
  under10: 'أقل من 10 دقائق', '10to20': 'من 10 إلى 20 دقيقة', '20to40': 'من 20 إلى 40 دقيقة', over40: 'أكثر من 40 دقيقة',
};

export function decide(check: CheckIn | null, last: SessionRecord | null, usualRestingHr: number | null = null): Decision {
  if (check?.redFlag) return { mode: 'stop', factor: 0, reasons: ['سجّلت عرضًا يستدعي التوقف. لا تتمرن اليوم، وتواصل مع طبيب قبل أن تعود.'] };
  if (last?.end === 'symptom-stop' && !check) return { mode: 'stop', factor: 0, reasons: ['آخر جلسة توقفت بسبب عرض خطر. سجّل حالتك اليوم أولًا، ولا تعد للتمرين قبل استشارة طبيب.'] };
  if (check?.ill) return { mode: 'stop', factor: 0, reasons: ['عندك مرض أو حرارة. الراحة اليوم أفضل من أي تمرين.'] };

  const recovery: string[] = [], reduced: string[] = [];
  if (last?.end === 'symptom-stop') recovery.push('آخر جلسة توقفت بسبب عرض خطر. استشر طبيبًا قبل أي مجهود.');
  if (check) {
    if (check.jointPain) recovery.push('ألم حاد أو في المفصل');
    if (check.fatigue >= 8) recovery.push(`التعب ${check.fatigue} من 10`);
    else if (check.fatigue >= 6) reduced.push(`التعب ${check.fatigue} من 10`);
    if (check.soreness >= 7) recovery.push(`ألم العضلات ${check.soreness} من 10`);
    else if (check.soreness >= 5) reduced.push(`ألم العضلات ${check.soreness} من 10`);
    if (check.sleep <= 1) recovery.push('نوم سيئ جدًا');
    else if (check.sleep === 2) reduced.push('نوم ضعيف');
    if (check.restingHr && usualRestingHr && check.restingHr >= usualRestingHr + 10) reduced.push('نبض الراحة أعلى من معتادك بـ 10 أو أكثر');
  }
  if (last) {
    const top = Math.max(last.finalRpe ?? 0, ...last.efforts.map((e) => e.rpe));
    if (last.end === 'fatigue-stop' || top >= 9) recovery.push('آخر جلسة كانت مجهدة جدًا');
    else if (top >= 7 || last.efforts.some((e) => e.talk === 'cannot')) reduced.push('آخر جلسة كانت أصعب من المطلوب');
  }
  if (recovery.length) return { mode: 'recovery', factor: 0.4, reasons: recovery };
  if (reduced.length) return { mode: 'reduced', factor: reduced.length >= 2 ? 0.5 : 0.7, reasons: reduced };
  return { mode: 'planned', factor: 1, reasons: check ? ['لا يوجد فيما سجّلته ما يستدعي التخفيف.'] : [] };
}

/** AHA: max ≈ 220 − age, moderate 50–70 %, vigorous 70–85 %. An estimate, not a measurement. */
export function hrZones(age: number | null) {
  if (!age || age < 10 || age > 100) return null;
  const max = 220 - age;
  return { max, moderateLow: Math.round(max * 0.5), moderateHigh: Math.round(max * 0.7), vigorousHigh: Math.round(max * 0.85) };
}

export type LiveAction = 'continue' | 'ease' | 'stop';
export interface LiveDecision { action: LiveAction; factor: number; message: string }

/** What to do right after an effort log during a workout. Again: can only keep or cut load. */
export function liveDecision(e: Pick<EffortLog, 'rpe' | 'talk' | 'hr'>, age: number | null): LiveDecision {
  const z = hrZones(age);
  if (e.rpe >= 9 || (z && e.hr && e.hr > z.vigorousHigh && e.talk === 'cannot'))
    return { action: 'stop', factor: 0, message: 'المجهود عالٍ جدًا. ننتقل للتهدئة الآن. امشِ ببطء حتى يهدأ نفسك.' };
  if (e.rpe >= 7 || e.talk === 'cannot' || (z && e.hr && e.hr > z.vigorousHigh))
    return { action: 'ease', factor: 0.6, message: 'خففنا ما تبقى من الجلسة: مدة أقصر وإيقاع أهدأ. المطلوب أن تقدر تتكلم.' };
  if (e.rpe >= 5 && e.talk === 'short')
    return { action: 'ease', factor: 0.8, message: 'هدّئ الإيقاع قليلًا. قصّرنا ما تبقى.' };
  return { action: 'continue', factor: 1, message: 'ممتاز، كمل على نفس الإيقاع بدون زيادة.' };
}

/** Median of earlier check-ins; needs at least two so one odd reading is not a baseline. */
export function usualRestingHr(checks: CheckIn[], beforeDate: string): number | null {
  const v = checks.filter((c) => c.date < beforeDate && c.restingHr).map((c) => c.restingHr as number).sort((a, b) => a - b);
  return v.length < 2 ? null : (v[Math.floor((v.length - 1) / 2)] as number);
}

/**
 * Picks the check-in and session that matter today.
 * - A symptom stop stays relevant for a week, and only a check-in made after it counts.
 * - Other sessions matter for two days; a session finished normally today does not change today's plan.
 */
export function decideFor(today: string, checks: CheckIn[], sessions: SessionRecord[]): { check: CheckIn | null; decision: Decision } {
  let check = checks.find((c) => c.date === today) ?? null;
  const recent = sessions.filter((s) => s.date <= today).sort((a, b) => b.startedAt - a.startedAt);
  const symptom = recent.find((s) => s.end === 'symptom-stop' && daysBetween(s.date, today) <= 7);
  let last: SessionRecord | null = symptom ?? null;
  if (symptom) { if (check && check.at <= symptom.startedAt + symptom.activeSec * 1000) check = null; }
  else last = recent.find((s) => daysBetween(s.date, today) <= 2 && (s.date < today || s.end === 'fatigue-stop')) ?? null;
  return { check, decision: decide(check, last, usualRestingHr(checks, today)) };
}
