import { useState } from 'react';
import { useStore } from '../state/store';
import type { WalkCapacity } from '../domain/types';
import { CAPACITY_LABEL } from '../domain/engine';
import { capacityOptions } from '../domain/plan';
import { addDays } from '../domain/dates';
import { inRange, parseNum } from '../domain/input';
import { Button, Card, Choice, Field, Notice } from '../ui/kit';
import { Figure } from '../ui/Figure';
import { RED_FLAGS } from '../domain/race';

export const checkNum = (t: string, lo: number, hi: number, required = false) => { const n = parseNum(t); return n === null ? (required ? 'هذا الحقل مطلوب.' : null) : inRange(n, lo, hi) ? null : `اكتب رقمًا بين ${lo} و ${hi}.`; };

export function Onboarding() {
  const { saveProfile, seed, today } = useStore();
  const [step, setStep] = useState(0), [tried, setTried] = useState(false), [risk, setRisk] = useState<'yes' | 'no' | null>(null);
  const [f, setF] = useState({ name: seed.name ?? '', h: seed.heightCm ? String(seed.heightCm) : '', w: seed.weightKg ? String(seed.weightKg) : '', age: '', date: addDays(today, 5), time: '06:00', km: '10', cut: '' });
  const [cap, setCap] = useState<WalkCapacity | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const e = { h: checkNum(f.h, 80, 250), w: checkNum(f.w, 25, 350), age: checkNum(f.age, 10, 100), km: checkNum(f.km, 1, 100, true), cut: checkNum(f.cut, 10, 1440), date: !f.date || !f.time ? 'اختر التاريخ والوقت.' : f.date < today ? 'التاريخ فات. اختر تاريخًا قادمًا.' : null };
  const ok = [risk !== null, !e.h && !e.w && !e.age && cap !== null, !e.date && !e.km && !e.cut][step];
  const next = async () => {
    if (!ok) { setTried(true); return; }
    setTried(false);
    if (step < 2) { setStep(step + 1); window.scrollTo(0, 0); return; }
    await saveProfile({ name: f.name.trim().slice(0, 60), heightCm: parseNum(f.h), weightKg: parseNum(f.w), age: parseNum(f.age), walkCapacity: cap as WalkCapacity, raceAt: `${f.date}T${f.time}`, raceKm: parseNum(f.km) as number, cutoffMin: parseNum(f.cut), createdAt: Date.now() });
  };
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)]">
      <div className="flex gap-1.5" role="img" aria-label={`الخطوة ${step + 1} من 3`}>{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 grow rounded-full ${i <= step ? 'bg-accent' : 'bg-line'}`} />)}</div>
      {step === 0 && <>
        <Figure id="interval-walking" play className="mx-auto h-44" />
        <h1 className="text-3xl font-bold leading-snug">نجهزك لسباقك بأمان</h1>
        <p className="text-mute">خمسة أيام ما تكفي لبناء لياقة سباق 10 كم. اللي نقدر عليه: توصل مرتاحًا، وتعرف إيقاعك، وتعرف متى توقف. المشي في السباق خيار طبيعي.</p>
        <Card className="flex flex-col gap-3">
          <Choice label="هل ينطبق عليك شيء من هذا؟ مرض في القلب أو السكري أو الضغط، أو ألم صدر، أو دوخة مع المجهود، أو طبيب طلب منك تجنب الرياضة." value={risk} onChange={setRisk} cols={2} options={[{ v: 'yes', label: 'نعم' }, { v: 'no', label: 'لا' }]} />
          {risk === 'yes' && <Notice tone="danger" icon="alert">راجع طبيبًا قبل أي تدريب أو سباق. تقدر تتصفح التطبيق، لكن لا تبدأ التمارين قبل موافقته.</Notice>}
          {tried && risk === null && <p className="text-sm text-danger">اختر إجابة حتى نكمل.</p>}
        </Card>
        <details className="rounded-2xl bg-card p-4"><summary className="min-h-8 cursor-pointer font-semibold">أعراض توقف عندها فورًا</summary><ul className="mt-2 list-disc ps-5 text-sm leading-7">{RED_FLAGS.map((r) => <li key={r}>{r}</li>)}</ul></details>
      </>}
      {step === 1 && <>
        <h1 className="text-2xl font-bold">عنك</h1>
        <Card className="flex flex-col gap-4">
          <Field label="الاسم" value={f.name} onChange={set('name')} mode="text" />
          <div className="grid grid-cols-2 gap-3"><Field label="الطول" unit="سم" value={f.h} onChange={set('h')} error={e.h} /><Field label="الوزن" unit="كجم" value={f.w} onChange={set('w')} error={e.w} /></div>
          <Field label="العمر (اختياري)" value={f.age} onChange={set('age')} error={e.age} mode="numeric" /><p className="-mt-2 text-sm text-mute">نستخدمه فقط لتقدير نطاق النبض.</p>
        </Card>
        <Card><Choice label="كم تقدر تمشي الآن بدون توقف وأنت مرتاح؟" value={cap} onChange={setCap} options={capacityOptions.map((v) => ({ v, label: CAPACITY_LABEL[v] }))} />{tried && !cap && <p className="mt-2 text-sm text-danger">اختر أقرب إجابة. عليها نحدد مدة التدريب.</p>}</Card>
      </>}
      {step === 2 && <>
        <h1 className="text-2xl font-bold">عن السباق</h1>
        <Card className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3"><Field label="التاريخ" type="date" value={f.date} onChange={set('date')} error={e.date} /><Field label="وقت البداية" type="time" value={f.time} onChange={set('time')} /></div>
          <div className="grid grid-cols-2 gap-3"><Field label="المسافة" unit="كم" value={f.km} onChange={set('km')} error={e.km} /><Field label="الحد الزمني" unit="دقيقة" value={f.cut} onChange={set('cut')} error={e.cut} placeholder="إن عرفته" /></div>
          <p className="text-sm text-mute">التاريخ المقترح بعد خمسة أيام من اليوم. عدّله لو كان مختلفًا.</p>
        </Card>
      </>}
      <div className="mt-auto flex gap-3 pt-2">{step > 0 && <Button kind="soft" big onClick={() => setStep(step - 1)}>رجوع</Button>}<Button big className="grow" onClick={() => void next()}>{step < 2 ? 'التالي' : 'ابدأ الخطة'}</Button></div>
    </main>
  );
}
