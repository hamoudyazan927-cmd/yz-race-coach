import { motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore, useToday } from '../state/store';
import { go } from '../state/router';
import { delKV, getKV, setKV, type LiveWorkout } from '../storage/db';
import type { SessionEnd, SessionRecord } from '../domain/types';
import { planMinutes, type Step } from '../domain/plan';
import { activeMs, ease, outcome, pause, remainingMs, resume, skip, startTimer, tick, toCooldown, type TimerState } from '../domain/timer';
import { liveDecision } from '../domain/engine';
import { byId, nameOf } from '../domain/exercises';
import { clock } from '../domain/pace';
import { PAIN_FLAGS, RED_FLAGS } from '../domain/race';
import { buzz, keepAwake } from '../platform/native';
import { hush, speak } from '../platform/voice';
import { Button, Card, H2, Notice, Num, Page, Scale, Sheet } from '../ui/kit';
import { Icon } from '../ui/icons';
import { Figure } from '../ui/Figure';
import { StopAdvice } from '../ui/StopAdvice';
import { DecisionNote } from '../ui/DecisionNote';
import { EffortSheet } from '../ui/EffortSheet';

const one = (id: string, label: string, sec: number, cue: string): Step => ({ kind: 'work', exerciseId: id, label, sec, phase: 'main', cue, easy: true });
const RACE_WARMUP: Step[] = [one('marching-in-place', 'مشي في المكان', 180, 'بهدوء، وحرّك ذراعيك.'), one('ankle-mobility', 'مرونة الكاحل', 60, 'دوائر بطيئة، وبدّل القدم بعد نصف المدة.'), one('dynamic-warmup', 'إحماء حركي', 60, 'رفع ركبة خفيف بدون مجهود.'), one('recovery-walking', 'مشي هادئ', 60, 'امشِ ببطء نحو خط البداية.')];
const PROMPT_EVERY_MS = 5 * 60_000;

export function Workout({ kind }: { kind: string }) {
  const { settings, saveSettings, saveSession, refresh, today, profile } = useStore();
  const info = useToday();
  const [live, setLive] = useState<LiveWorkout | null>(null), [loaded, setLoaded] = useState(false), [now, setNow] = useState(Date.now());
  const [sheet, setSheet] = useState<'effort' | 'symptom' | 'quit' | null>(null), [toast, setToast] = useState(''), [record, setRecord] = useState<SessionRecord | null>(null), [awake, setAwake] = useState(true);
  const ref = useRef<LiveWorkout | null>(null), warned = useRef(-1), finishing = useRef(false);
  const cfg = useRef(settings); cfg.current = settings;

  const commit = useCallback((l: LiveWorkout) => { const v = { ...l, savedAt: Date.now() }; ref.current = v; setLive(v); void setKV('liveWorkout', v); }, []);
  const announce = useCallback((s: Step | undefined) => { if (!s) return; speak(s.kind === 'rest' ? 'راحة' : `${s.label}. ${s.cue}`, cfg.current.voice); void buzz(cfg.current.haptics, true); }, []);

  const finish = useCallback(async (l: LiveWorkout, end: SessionEnd) => {
    if (finishing.current) return;
    finishing.current = true;
    const r: SessionRecord = { id: l.id, date: l.date, startedAt: l.startedAt, planDay: l.planDay, title: l.title, activeSec: Math.round(activeMs(l.timer, Date.now()) / 1000), end, completed: l.timer.completed, skipped: l.timer.skipped, efforts: l.efforts, finalRpe: null };
    ref.current = null; setSheet(null); setRecord(r); setLive(null);
    await saveSession(r); await delKV('liveWorkout'); await refresh();
  }, [saveSession, refresh]);

  // Restore an unfinished session, frozen at the last saved moment so closed time is never counted.
  useEffect(() => {
    let on = true;
    void getKV('liveWorkout').then((l) => { if (!on) return; if (l) { const v = { ...l, timer: l.timer.status === 'running' ? pause(l.timer, l.savedAt) : l.timer }; ref.current = v; setLive(v); } setLoaded(true); });
    return () => { on = false; hush(); };
  }, []);
  const active = !!live;
  useEffect(() => {
    if (!active) return;
    void keepAwake(true).then(setAwake);
    const vis = () => { if (document.visibilityState === 'visible') void keepAwake(true).then(setAwake); else if (ref.current) void setKV('liveWorkout', { ...ref.current, savedAt: Date.now() }); };
    document.addEventListener('visibilitychange', vis);
    let saved = Date.now();
    const t = setInterval(() => {
      const l = ref.current, n = Date.now(); setNow(n);
      if (!l) return;
      const next = tick(l.timer, n);
      if (next !== l.timer) {
        const v = { ...l, timer: next }; commit(v);
        if (next.status === 'done') { speak('انتهت الجلسة. أحسنت.', cfg.current.voice); void finish(v, l.stopReason ? 'fatigue-stop' : outcome(next)); }
        else if (next.status === 'running') announce(next.steps[next.index]);
        return;
      }
      const s = l.timer.steps[l.timer.index], left = remainingMs(l.timer, n);
      if (l.timer.status === 'running' && s && s.sec >= 30 && left <= 10_000 && left > 8000 && warned.current !== l.timer.index) { warned.current = l.timer.index; speak('باقي عشر ثوانٍ', cfg.current.voice); }
      if (n - saved > 4000) { saved = n; void setKV('liveWorkout', { ...l, savedAt: n }); }
    }, 200);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); void keepAwake(false); };
  }, [active, announce, commit, finish]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 7000); return () => clearTimeout(t); }, [toast]);

  if (!loaded) return null;
  if (record) return <Summary r={record} onRpe={async (finalRpe) => { const r = { ...record, finalRpe }; setRecord(r); await saveSession(r); }} />;

  if (!live) {
    const ex = byId(kind), day = info.status.state === 'active' ? info.status.day : null;
    const session = kind === 'race-warmup' ? { title: 'إحماء السباق', steps: RACE_WARMUP, day: null, back: 'race' }
      : ex?.inPlan ? { title: `تجربة ${ex.ar}`, steps: [one(ex.id, ex.ar, 60, ex.how[1] ?? '')], day: null, back: `library/${ex.id}` }
      : kind === 'free' && info.status.state === 'before' ? { title: 'مشي خفيف', steps: info.steps, day: null, back: '' }
      : day ? { title: day.title, steps: info.steps, day: day.day, back: '' } : null;
    if (info.decision.mode === 'stop') return <Page title="لا تدريب اليوم" back=""><DecisionNote d={info.decision} /><StopAdvice /><Button kind="soft" onClick={() => go('checkin')}>حدّث حالتي</Button></Page>;
    if (!session || !session.steps.length) return <Page title="ما فيه جلسة اليوم" back=""><p className="text-mute">خطة الخمسة أيام غير نشطة اليوم. راجع تاريخ السباق في الإعدادات.</p><Button onClick={() => go('plan')}>افتح الخطة</Button></Page>;
    if (session.day && !info.check) return <Page title={session.title} back=""><p className="text-mute">سجّل حالتك أولًا حتى نضبط مدة الجلسة.</p><Button big onClick={() => go('checkin/today', true)}>سجّل حالتك</Button></Page>;
    const begin = () => { const t0 = Date.now(), timer = startTimer(session.steps, t0); finishing.current = false; warned.current = -1; commit({ id: crypto.randomUUID(), date: today, startedAt: t0, planDay: session.day, title: session.title, timer, efforts: [], stopReason: null, savedAt: t0 }); setNow(t0); announce(session.steps[0]); void refresh(); };
    return (
      <Page title={session.title} back={session.back}>
        <Card className="!p-3"><Figure id={session.steps[0]?.exerciseId ?? ''} play className="mx-auto h-52" /></Card>
        <DecisionNote d={info.decision} />
        <p className="text-mute"><Num>{planMinutes(session.steps)}</Num> دقيقة. ابقَ على إيقاع تقدر تتكلم معه، ووقّف متى احتجت.</p>
        <ul className="divide-y divide-line rounded-3xl bg-card px-5">{session.steps.map((s, i) => <li key={i} className="flex min-h-12 items-center justify-between"><span className={s.kind === 'rest' ? 'text-mute' : 'font-medium'}>{s.label}</span><Num className="text-mute">{clock(s.sec)}</Num></li>)}</ul>
        <Button big onClick={begin}><Icon name="play" />ابدأ الآن</Button>
      </Page>);
  }

  const T = live.timer, step = T.steps[T.index] as Step, left = remainingMs(T, now), next = T.steps[T.index + 1], frac = 1 - left / (step.sec * 1000), paused = T.status === 'paused';
  const set = (timer: TimerState, extra: Partial<LiveWorkout> = {}) => { const v = { ...live, ...extra, timer }; commit(v); return v; };
  const doneMs = activeMs(T, now), lastLog = live.efforts.at(-1)?.atSec ?? 0, due = step.phase === 'main' && doneMs - lastLog * 1000 > PROMPT_EVERY_MS;
  const openStop = () => { set(pause(T, Date.now())); hush(); setSheet('symptom'); };
  const onSkip = () => { const t = skip(T, Date.now()), v = set(t); if (t.status === 'done') void finish(v, live.stopReason ? 'fatigue-stop' : outcome(t)); else if (t.status === 'running') announce(t.steps[t.index]); };
  const R = 104, C = 2 * Math.PI * R;
  return (
    <main className={`flex min-h-dvh flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] ${step.kind === 'rest' || step.easy ? 'bg-calm-soft' : 'bg-bg'} transition-colors duration-500`}>
      <div className="mx-auto flex w-full max-w-xl grow flex-col gap-3">
        <header className="flex items-center gap-2"><button type="button" aria-label="إنهاء الجلسة" onClick={() => { set(pause(T, Date.now())); setSheet('quit'); }} className="-ms-2 grid size-12 place-items-center"><Icon name="stop" /></button>
          <div className="grow"><p className="font-semibold">{live.title}</p><p className="text-sm text-mute">الخطوة <Num>{T.index + 1}</Num> من <Num>{T.steps.length}</Num></p></div>
          <button type="button" aria-label={settings.voice ? 'إيقاف الصوت' : 'تشغيل الصوت'} aria-pressed={settings.voice} onClick={() => { if (settings.voice) hush(); void saveSettings({ ...settings, voice: !settings.voice }); }} className="grid size-12 place-items-center"><Icon name={settings.voice ? 'sound' : 'mute'} /></button></header>
        <div className="flex gap-1" aria-hidden="true">{T.steps.map((_, i) => <span key={i} className="h-1.5 grow overflow-hidden rounded-full bg-line"><span className="block h-full bg-accent" style={{ width: `${i < T.index ? 100 : i === T.index ? frac * 100 : 0}%` }} /></span>)}</div>

        {/* Enter animation only: the instruction must never wait for an exit animation to finish. */}
        <motion.div key={T.index} initial={{ opacity: 0.2, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }} className="text-center"><h1 className="mt-1 text-2xl font-bold">{step.label}</h1><p className="mt-1 min-h-12 text-mute">{step.cue}</p></motion.div>

        <div className="relative mx-auto aspect-square w-full max-w-[min(19rem,40dvh)]">
          <svg viewBox="0 0 230 230" className="absolute inset-0 -rotate-90" aria-hidden="true"><circle cx="115" cy="115" r={R} fill="var(--card)" stroke="var(--line)" strokeWidth="10" /><circle cx="115" cy="115" r={R} fill="none" stroke={step.kind === 'rest' || step.easy ? 'var(--calm)' : 'var(--accent)'} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * frac} /></svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><Figure id={step.exerciseId} play={!paused && step.kind === 'work'} className="h-[46%]" /><Num className="text-6xl font-bold leading-none" >{clock(Math.ceil(left / 1000))}</Num></div>
        </div>
        <p className="text-center text-sm text-mute" >{next ? <>التالي: {next.label}، <Num>{clock(next.sec)}</Num></> : 'آخر خطوة'}</p>

        <div aria-live="polite">{toast ? <Notice tone="calm">{toast}</Notice> : T.heldAway ? <Notice>وقّفنا المؤقت لأن التطبيق كان في الخلفية. اضغط استئناف لما تكون جاهزًا.</Notice> : !awake ? <Notice>أبقِ الشاشة مفتوحة أثناء التمرين حتى لا يتوقف المؤقت.</Notice> : null}</div>

        <div className="mt-auto flex flex-col gap-2.5">
          <div className="grid grid-cols-[1fr_auto] gap-2.5">
            <Button big className="!min-h-20 text-xl" onClick={() => { const n = Date.now(); if (paused) { set(resume(T, n)); announce(step); } else { set(pause(T, n)); hush(); } }}><Icon name={paused ? 'play' : 'pause'} size={30} />{paused ? 'استئناف' : 'إيقاف مؤقت'}</Button>
            <Button big kind="soft" className="!min-h-20" onClick={onSkip}><Icon name="skip" />تخطّي</Button>
          </div>
          <div className="grid grid-cols-2 gap-2.5"><Button big kind="calm" className={`!px-2 ${due ? 'ring-2 ring-calm' : 'border border-line'}`} onClick={() => setSheet('effort')}><Icon name="pulse" />{due ? 'كيف مجهودك؟' : 'سجّل التعب'}</Button><Button big kind="danger" className="!px-2" onClick={openStop}><Icon name="alert" />مو بخير</Button></div>
        </div>
      </div>

      <EffortSheet open={sheet === 'effort'} onClose={() => setSheet(null)} onSave={(e) => {
        const l = ref.current; if (!l) return;
        const n = Date.now(), d = liveDecision(e, profile?.age ?? null), efforts = [...l.efforts, { ...e, atSec: Math.round(activeMs(l.timer, n) / 1000) }];
        let timer = l.timer; if (d.action === 'ease') timer = ease(timer, d.factor); if (d.action === 'stop') { timer = toCooldown(timer, n); if (timer.status === 'paused') timer = resume(timer, n); }
        commit({ ...l, efforts, timer, stopReason: d.action === 'stop' ? 'fatigue' : l.stopReason }); setSheet(null); setToast(d.message); speak(d.message, settings.voice);
      }} />
      <Sheet open={sheet === 'symptom'} onClose={() => setSheet(null)} title="وش تحس فيه؟">
        <div className="flex flex-col gap-3"><ul className="list-disc ps-5 leading-8">{RED_FLAGS.map((r) => <li key={r}>{r}</li>)}</ul>
          <button type="button" onClick={() => void finish(live, 'symptom-stop')} className="min-h-16 rounded-2xl bg-danger px-5 text-lg font-bold text-card">عندي واحد من هذي الأعراض</button>
          <p className="text-sm text-mute">{PAIN_FLAGS}</p><Button kind="soft" big onClick={() => void finish(live, 'fatigue-stop')}>ألم أو تعب شديد، أنهِ الجلسة</Button><Button kind="ghost" onClick={() => setSheet(null)}>أنا بخير، رجوع</Button></div>
      </Sheet>
      <Sheet open={sheet === 'quit'} onClose={() => setSheet(null)} title="تنهي الجلسة؟"><p className="mb-4 text-mute">نحفظ اللي سويته، وتنحسب الجلسة منتهية مبكرًا.</p><div className="grid grid-cols-2 gap-3"><Button kind="soft" big onClick={() => setSheet(null)}>أكمل</Button><Button big onClick={() => void finish(live, 'ended-early')}>أنهِ واحفظ</Button></div></Sheet>
    </main>
  );
}

function Summary({ r, onRpe }: { r: SessionRecord; onRpe: (n: number) => void }) {
  const TITLE: Record<SessionEnd, string> = { completed: 'خلّصت الجلسة', 'ended-early': 'حفظنا جلستك', 'fatigue-stop': 'قرار سليم', 'symptom-stop': 'وقّفنا الجلسة' };
  const counts = [...r.completed.reduce((m, c) => m.set(c.exerciseId, (m.get(c.exerciseId) ?? 0) + c.sec), new Map<string, number>())];
  return (
    <Page title={TITLE[r.end]}>
      {r.end === 'symptom-stop' ? <StopAdvice list /> : r.end === 'fatigue-stop' ? <Notice tone="calm">وقفت لما احتجت، وهذا المطلوب. بنخفف الجلسة القادمة.</Notice> : null}
      <Card><p className="text-mute">وقت النشاط</p><Num className="text-5xl font-bold">{clock(r.activeSec)}</Num>
        {counts.length > 0 ? <ul className="mt-4 divide-y divide-line">{counts.map(([id, sec]) => <li key={id} className="flex min-h-11 items-center justify-between"><span>{nameOf(id)}</span><Num className="text-mute">{clock(sec)}</Num></li>)}</ul> : <p className="mt-3 text-mute">ما اكتمل أي تمرين في هذه الجلسة.</p>}</Card>
      {r.end !== 'symptom-stop' && <Card><Scale label="كيف كانت الجلسة كاملة؟" value={r.finalRpe} onChange={onRpe} low="سهلة جدًا" high="أقصى مجهود" /></Card>}
      <H2>بعد التمرين</H2><p className="-mt-2 text-mute">اشرب ماء حسب عطشك، وامشِ بهدوء دقائق قبل ما تجلس.</p>
      <Button big onClick={() => go('')}>الرئيسية</Button>
    </Page>
  );
}
