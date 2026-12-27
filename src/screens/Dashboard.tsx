import { useEffect, useState } from 'react';
import { useStore, useToday } from '../state/store';
import { go } from '../state/router';
import { countdown, longDate } from '../domain/dates';
import { doneDays } from '../domain/analytics';
import { planMinutes } from '../domain/plan';
import { Button, Card, H2, Notice, Num } from '../ui/kit';
import { Icon } from '../ui/icons';
import { Track, type LaneState } from '../ui/Track';
import { DecisionNote } from '../ui/DecisionNote';
import { Figure } from '../ui/Figure';
import { History } from '../ui/History';

export function Dashboard() {
  const { profile, sessions, today, hasLiveWorkout, hasLiveTrack } = useStore();
  const { plan, status, check, decision, steps, doneToday } = useToday();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!profile) return null;
  const c = countdown(profile.raceAt, now), done = doneDays(sessions, plan), p2 = (n: number) => String(n).padStart(2, '0');
  const lanes = plan.map<LaneState>((d) => (done.includes(d.day) ? 'done' : d.date === today ? 'today' : d.date < today ? 'missed' : 'next'));
  const day = status.state === 'active' ? status.day : null;
  const word = c.days === 1 ? 'يوم' : c.days === 2 ? 'يومان' : c.days >= 3 && c.days <= 10 ? 'أيام' : 'يومًا';
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-32 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <header className="flex items-center gap-1"><div className="grow"><h1 className="text-2xl font-bold">{profile.name ? `أهلًا ${profile.name}` : 'أهلًا بك'}</h1><p className="text-sm text-mute">{longDate(today)}</p></div>
        <button type="button" aria-label="مكتبة التمارين" onClick={() => go('library')} className="grid size-12 place-items-center"><Icon name="book" /></button>
        <button type="button" aria-label="الإعدادات" onClick={() => go('settings')} className="grid size-12 place-items-center"><Icon name="gear" /></button></header>

      <Card className="!p-4">
        <Track lanes={lanes}>
          {c.past ? <div><p className="text-xl font-bold">{status.state === 'race' ? 'بدأ السباق' : 'انتهى الموعد'}</p>{status.state === 'after' && <button type="button" className="min-h-11 font-semibold text-accent underline" onClick={() => go('settings')}>حدّد سباقًا جديدًا</button>}</div>
            : <div className="leading-tight">{c.days > 0 && <p><Num className="text-5xl font-bold">{c.days}</Num> <span className="font-semibold">{word}</span></p>}<Num className={c.days > 0 ? 'mt-1 text-xl text-mute' : 'text-4xl font-bold'}>{p2(c.hours)}:{p2(c.minutes)}:{p2(c.seconds)}</Num><p className="mt-1 text-xs text-mute">على سباق <Num>{profile.raceKm}</Num> كم</p></div>}
        </Track>
        <div className="mt-4 flex items-center gap-3"><span className="text-sm text-mute">أنجزت من الخطة</span><div className="h-2 grow overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${done.length * 20}%` }} /></div><span className="text-sm font-semibold"><Num>{done.length}</Num> من <Num>5</Num> (<Num>{done.length * 20}%</Num>)</span></div>
      </Card>

      {hasLiveWorkout && <Button big onClick={() => go('workout/today')}><Icon name="play" />أكمل جلستك المفتوحة</Button>}
      {hasLiveTrack && <Button big kind="calm" onClick={() => go('track')}><Icon name="track" />عندك تسجيل مسافة مفتوح</Button>}
      <DecisionNote d={decision} />

      {status.state === 'race' ? (
        <Card className="flex flex-col gap-3"><H2>اليوم سباقك</H2><p className="text-mute">لا تدريب اليوم. راجع التجهيزات والإحماء واستراتيجية المشي.</p><Button big onClick={() => go('race')}>افتح يوم السباق</Button></Card>
      ) : status.state !== 'after' && (
        <Card className="flex flex-col gap-4">
          <div className="flex items-center gap-3"><div className="grow"><p className="text-sm text-mute">{day ? `اليوم ${day.day} من 5` : `الخطة تبدأ بعد ${status.state === 'before' ? status.startsIn : ''} يوم`}</p><H2>{decision.mode === 'stop' ? 'راحة' : doneToday ? 'خلّصت تدريب اليوم' : day ? day.title : 'مشي خفيف اختياري'}</H2>
            <p className="mt-1 text-sm text-mute">{decision.mode === 'stop' ? 'جسمك أهم من الخطة.' : doneToday ? 'كفاية عليك اليوم. الراحة جزء من الخطة.' : <><Num>{planMinutes(steps)}</Num> دقيقة. {day ? day.purpose : 'حافظ على حركة خفيفة بدون زيادة.'}</>}</p></div>
            <Figure id={steps[0]?.exerciseId ?? 'recovery-walking'} className="h-24 shrink-0" /></div>
          {decision.mode !== 'stop' && !doneToday && !hasLiveWorkout && <Button big onClick={() => go(check ? `workout/${day ? 'today' : 'free'}` : `checkin/${day ? 'today' : 'free'}`)}><Icon name="play" />{check ? 'ابدأ التدريب' : 'سجّل حالتك وابدأ'}</Button>}
          {day && <Button kind="soft" onClick={() => go(`plan/${day.day}`)}>تفاصيل التمارين</Button>}
        </Card>)}

      <Card className="flex items-center gap-3"><Icon name="pulse" className="shrink-0 text-accent" /><div className="grow"><p className="font-semibold">{check ? <>تعبك اليوم <Num>{check.fatigue}</Num> من <Num>10</Num></> : 'ما سجّلت تعبك اليوم'}</p><p className="text-sm text-mute">{check ? <>ألم العضلات <Num>{check.soreness}</Num> من <Num>10</Num></> : 'نستخدمه لتخفيف التدريب إذا احتجت.'}</p></div><Button kind="soft" onClick={() => go('checkin')}>{check ? 'عدّل' : 'سجّل'}</Button></Card>
      <section className="flex flex-col gap-2"><div className="px-1"><H2>آخر نشاط</H2></div><History limit={3} /></section>
      <Notice>خمسة أيام ما تبني لياقة 10 كم. الهدف توصل مرتاحًا، والمشي أو الانسحاب خيار سليم.</Notice>
    </main>
  );
}
