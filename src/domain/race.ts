import type { ActivityRecord } from './types';
import { paceSecPerKm } from './pace';

export interface CutoffCheck {
  /** Slowest average pace that still meets the cut-off. */
  neededPace: number;
  /** User's own average from recorded activities of at least 1 km; null if there are none. */
  ownPace: number | null;
  ownKm: number;
  /** ownPace × distance. Plain arithmetic: ignores fatigue, heat and stops. */
  arithmeticMin: number | null;
  verdict: 'no-data' | 'faster-than-needed' | 'close' | 'slower-than-needed';
}
export function checkCutoff(km: number, cutoffMin: number, activities: ActivityRecord[]): CutoffCheck {
  const neededPace = (cutoffMin * 60) / km;
  const own = activities.filter((a) => a.distanceM >= 1000 && a.durationSec > 0);
  const m = own.reduce((a, x) => a + x.distanceM, 0), s = own.reduce((a, x) => a + x.durationSec, 0);
  const ownPace = paceSecPerKm(m, s);
  if (ownPace === null) return { neededPace, ownPace: null, ownKm: 0, arithmeticMin: null, verdict: 'no-data' };
  const ratio = ownPace / neededPace;
  return { neededPace, ownPace, ownKm: m / 1000, arithmeticMin: (ownPace * km) / 60, verdict: ratio > 1 ? 'slower-than-needed' : ratio > 0.9 ? 'close' : 'faster-than-needed' };
}

export const CHECKLIST: { id: string; label: string; hint?: string }[] = [
  { id: 'shoes', label: 'حذاء مجرّب', hint: 'لا تلبس حذاء جديدًا يوم السباق.' },
  { id: 'clothes', label: 'ملابس مريحة وجوارب ما تسبب احتكاكًا' },
  { id: 'bib', label: 'رقم السباق والدبابيس' },
  { id: 'cutoff', label: 'عرفت الحد الزمني من المنظم' },
  { id: 'route', label: 'عرفت البداية والمواقف ونقاط الماء والإسعاف' },
  { id: 'weather', label: 'شيّكت على الطقس', hint: 'في الحر الشديد خفف جدًا أو اعتذر عن المشاركة.' },
  { id: 'phone', label: 'جوال مشحون ورقم شخص للطوارئ' },
  { id: 'food', label: 'وجبة خفيفة معتاد عليها وماء', hint: 'لا تجرّب أكلًا جديدًا.' },
  { id: 'exit', label: 'قررت مسبقًا أن الانسحاب خيار عادي', hint: 'تحديد نقطة خروج أو توصيلة يريحك.' },
];

export const RED_FLAGS = [
  'ألم أو ضغط في الصدر، أو ألم يمتد للذراع أو الرقبة أو الفك',
  'ضيق نفس شديد أو لا يتحسن مع الوقوف',
  'دوخة شديدة أو إغماء',
  'ارتباك، أو سخونة شديدة مع توقف التعرق',
  'خفقان غير طبيعي أو عرق بارد مع غثيان',
];
export const PAIN_FLAGS = 'ألم حاد في مفصل، أو ألم يغيّر طريقة مشيك: وقّف ولا تكمل عليه.';
