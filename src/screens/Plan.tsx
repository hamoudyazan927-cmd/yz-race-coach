import { useStore, useToday } from '../state/store';
import { go } from '../state/router';
import type { PlanDay, Step } from '../domain/plan';
import { adapt, planMinutes } from '../domain/plan';
import { CAPACITY_LABEL } from '../domain/engine';
import { capacityOptions } from '../domain/plan';
import { doneDays } from '../domain/analytics';
import { longDate } from '../domain/dates';
import { clock } from '../domain/pace';
import { Button, Card, Choice, H2, Notice, Num, Page } from '../ui/kit';
import { Icon } from '../ui/icons';
import { Figure } from '../ui/Figure';
import { DecisionNote } from '../ui/DecisionNote';

const KIND = { train: 'تدريب', recovery: 'استشفاء', rest: 'راحة' };
const PHASE = { warmup: 'الإحماء', main: 'الأساسي', cooldown: 'التهدئة' };

export function Plan({ day }: { day?: string }) {
  const { profile, saveProfile, sessions, today } = useStore();
  const t = useToday();
  const chosen = t.plan.find((d) => String(d.day) === day);
  if (!profile) return null;
  if (chosen) return <Day d={chosen} />;
  const done = doneDays(sessions, t.plan);
  return (
    <Page title="خطة الخمسة أيام">
      <p className="text-mute">الأيام الخمسة قبل سباقك. ما نزيد الحمل فيها، وإذا فاتك يوم لا تعوّضه.</p>
      <ol className="flex flex-col gap-2.5">{t.plan.map((d) => { const isToday = d.date === today, ok = done.includes(d.day); return (
        <li key={d.day}><button type="button" onClick={() => go(`plan/${d.day}`)} className={`flex min-h-20 w-full items-center gap-4 rounded-3xl bg-card p-4 text-start ${isToday ? 'ring-2 ring-accent' : ''}`}>
          <span className={`grid size-12 shrink-0 place-items-center rounded-full text-lg font-bold ${ok ? 'bg-accent text-on-accent' : d.kind === 'train' ? 'bg-accent-soft text-accent' : 'bg-calm-soft text-calm'}`}>{ok ? <Icon name="check" /> : <Num>{d.day}</Num>}</span>
          <span className="min-w-0 grow"><span className="block font-bold">{d.title}</span><span className="block text-sm text-mute">{longDate(d.date)}{isToday ? '، اليوم' : d.date < today && !ok ? '، فات' : ''}</span></span>
          <span className="shrink-0 text-end text-sm"><span className="block font-semibold">{KIND[d.kind]}</span><span className="text-mute"><Num>{planMinutes(d.steps)}</Num> د</span></span>
        </button></li>); })}
        <li><button type="button" onClick={() => go('race')} className="flex min-h-20 w-full items-center gap-4 rounded-3xl bg-ink p-4 text-start text-bg"><span className="grid size-12 place-items-center"><Icon name="flag" /></span><span><span className="block font-bold">يوم السباق</span><span className="block text-sm opacity-80">{longDate(profile.raceAt.slice(0, 10))}</span></span></button></li>
      </ol>
      <Card><Choice label="كم تقدر تمشي الآن بدون توقف؟" cols={2} value={profile.walkCapacity} onChange={(walkCapacity) => void saveProfile({ ...profile, walkCapacity })} options={capacityOptions.map((v) => ({ v, label: CAPACITY_LABEL[v] }))} /><p className="mt-3 text-sm text-mute">تتعدل مدة الجلسات مباشرة حسب اختيارك. اختر قدرتك الفعلية وليس اللي تتمناها.</p></Card>
      <Notice tone="calm">تمارين القوة والقفز موجودة في المكتبة للتثقيف فقط، وما تدخل في خطتك قبل السباق.</Notice>
      <Button kind="soft" onClick={() => go('library')}><Icon name="book" />مكتبة التمارين</Button>
    </Page>
  );
}
function Day({ d }: { d: PlanDay }) {
  const { today } = useStore(), t = useToday();
  const isToday = d.date === today, steps = isToday ? adapt(d.steps, t.decision) : d.steps;
  const groups = (['warmup', 'main', 'cooldown'] as const).map((p) => [p, steps.filter((s) => s.phase === p)] as const).filter(([, s]) => s.length);
  return (
    <Page title={d.title} back="plan">
      <p className="text-mute">{longDate(d.date)}، <Num>{planMinutes(steps)}</Num> دقيقة. {d.purpose}</p>
      {isToday && <DecisionNote d={t.decision} />}
      {groups.map(([p, list]) => <section key={p} className="flex flex-col gap-2"><div className="px-1"><H2>{PHASE[p]}</H2></div><ul className="divide-y divide-line rounded-3xl bg-card px-4">{list.map((s, i) => <StepRow key={i} s={s} />)}</ul></section>)}
      {isToday ? t.doneToday ? <Notice tone="calm" icon="check">خلّصت تدريب اليوم. الباقي راحة.</Notice> : t.decision.mode !== 'stop' && <Button big onClick={() => go(t.check ? 'workout/today' : 'checkin/today')}><Icon name="play" />{t.check ? 'ابدأ التدريب' : 'سجّل حالتك وابدأ'}</Button>
        : <Notice tone="calm">{d.date < today ? 'هذا اليوم فات. لا تعوّضه بجلسة إضافية.' : 'تقدر تبدأ هذه الجلسة في يومها.'}</Notice>}
    </Page>
  );
}
const StepRow = ({ s }: { s: Step }) => s.kind === 'rest'
  ? <li className="flex min-h-12 items-center justify-between text-sm text-mute"><span>راحة</span><Num>{clock(s.sec)}</Num></li>
  : <li><button type="button" onClick={() => go(`library/${s.exerciseId}`)} className="flex min-h-18 w-full items-center gap-3 py-2 text-start"><Figure id={s.exerciseId} className="h-14 shrink-0" /><span className="grow"><span className="block font-semibold">{s.label}</span><span className="block text-sm text-mute">{s.cue}</span></span><Num className="font-semibold">{clock(s.sec)}</Num></button></li>;
