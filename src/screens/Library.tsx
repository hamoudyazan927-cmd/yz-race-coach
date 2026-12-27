import { useState } from 'react';
import { go } from '../state/router';
import { byId, CATEGORY, EXERCISES, FOCUS, LEVEL, type Category, type Focus } from '../domain/exercises';
import { Button, Card, H2, Notice, Page } from '../ui/kit';
import { Icon } from '../ui/icons';
import { Figure } from '../ui/Figure';

export function Library({ id }: { id?: string }) {
  const [focus, setFocus] = useState<Focus | null>(null);
  const ex = id ? byId(id) : undefined;
  if (ex) return <Detail id={ex.id} />;
  return (
    <Page title="مكتبة التمارين" back="">
      <div role="group" aria-label="تصفية حسب الهدف" className="flex flex-wrap gap-2">{([null, ...Object.keys(FOCUS)] as (Focus | null)[]).map((f) => <button type="button" key={f ?? 'all'} aria-pressed={focus === f} onClick={() => setFocus(f)} className={`min-h-11 rounded-full px-4 font-medium ${focus === f ? 'bg-accent text-on-accent' : 'bg-card'}`}>{f ? FOCUS[f] : 'الكل'}</button>)}</div>
      {(Object.keys(CATEGORY) as Category[]).map((c) => { const list = EXERCISES.filter((e) => e.category === c && (!focus || e.focus.includes(focus))); return list.length > 0 && (
        <section key={c} className="flex flex-col gap-2"><div className="px-1"><H2>{CATEGORY[c].ar}</H2></div>
          <div className="grid grid-cols-2 gap-2.5">{list.map((e) => <button type="button" key={e.id} onClick={() => go(`library/${e.id}`)} className="flex flex-col rounded-3xl bg-card p-3 text-start"><Figure id={e.id} className="mx-auto h-28" /><span className="mt-2 font-bold leading-snug">{e.ar}</span><span dir="ltr" className="text-end text-xs text-mute">{e.en}</span><span className={`mt-1.5 text-xs font-semibold ${e.inPlan ? 'text-ok' : 'text-warn-ink'}`}>{e.inPlan ? 'ضمن خطتك' : 'بعد السباق'}</span></button>)}</div>
        </section>); })}
    </Page>
  );
}
function Detail({ id }: { id: string }) {
  const e = byId(id)!;
  return (
    <Page title={e.ar} back="library">
      <p dir="ltr" className="-mt-4 text-end text-mute">{e.en}</p>
      <Card className="!p-3"><Figure id={e.id} play label={`رسم متحرك يوضح ${e.ar}`} className="mx-auto h-64" /></Card>
      {!e.inPlan && <Notice icon="alert"><p className="font-bold">للتثقيف فقط قبل السباق</p><p>{e.why}</p></Notice>}
      <Card><dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5"><dt className="text-mute">المدة والتكرار</dt><dd className="font-medium">{e.dose}</dd><dt className="text-mute">الصعوبة</dt><dd className="font-medium">{LEVEL[e.level]}</dd><dt className="text-mute">العضلات</dt><dd className="font-medium">{e.muscles.join('، ')}</dd><dt className="text-mute">الهدف</dt><dd className="font-medium">{e.focus.map((f) => FOCUS[f]).join('، ')}</dd></dl></Card>
      <Card><H2>طريقة التنفيذ</H2><ol className="mt-3 flex list-decimal flex-col gap-2 ps-6">{e.how.map((h) => <li key={h}>{h}</li>)}</ol></Card>
      <Card><H2>أخطاء شائعة</H2><ul className="mt-3 flex list-disc flex-col gap-2 ps-6">{e.mistakes.map((h) => <li key={h}>{h}</li>)}</ul></Card>
      <section className="flex flex-col gap-2"><div className="px-1"><H2>بدائل منخفضة التأثير</H2></div><ul className="divide-y divide-line rounded-3xl bg-card px-4">{e.alternatives.map((a) => <li key={a}><button type="button" onClick={() => go(`library/${a}`)} className="flex min-h-18 w-full items-center gap-3 text-start"><Figure id={a} className="h-14" /><span className="grow font-semibold">{byId(a)?.ar}</span><Icon name="next" className="text-mute" /></button></li>)}</ul></section>
      {e.inPlan && <Button big onClick={() => go(`workout/${e.id}`)}><Icon name="play" />جرّبه لمدة دقيقة</Button>}
    </Page>
  );
}
