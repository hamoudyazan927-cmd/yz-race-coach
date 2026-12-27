import { useMemo, useState, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../state/store';
import { daily, exerciseCounts, speedSeries, totals } from '../domain/analytics';
import { addDays, longDate, shortDate } from '../domain/dates';
import { nameOf } from '../domain/exercises';
import { Card, Choice, H2, Num, Page } from '../ui/kit';
import { History } from '../ui/History';

type Row = { date: string; v: number | null };
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const Tip = ({ active, payload, unit }: { active?: boolean; payload?: readonly { payload?: Row }[]; unit: string }) => { const r = payload?.[0]?.payload; return active && r && r.v !== null ? <div className="rounded-xl border border-line bg-card px-3 py-2 text-sm shadow-lg"><p className="text-mute">{longDate(r.date)}</p><p className="font-bold"><Num>{r.v}</Num> {unit}</p></div> : null; };

function Chart({ title, unit, rows, line, max, empty }: { title: string; unit: string; rows: Row[]; line?: boolean; max?: number; empty: string }) {
  const some = rows.some((r) => r.v !== null && (max !== undefined || r.v > 0)), filled = rows.filter((r) => r.v);
  const axes = [
    <CartesianGrid key="g" vertical={false} stroke="var(--line)" />,
    <XAxis key="x" dataKey="date" reversed tickFormatter={shortDate} tick={{ fill: 'var(--mute)', fontSize: 12 }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} minTickGap={18} />,
    <YAxis key="y" orientation="right" width={34} domain={[0, max ?? 'auto']} allowDecimals={max === undefined} tickCount={max ? 6 : 4} tick={{ fill: 'var(--mute)', fontSize: 12 }} axisLine={false} tickLine={false} />,
    <Tooltip key="t" content={<Tip unit={unit} />} cursor={line ? { stroke: 'var(--mute)' } : { fill: 'var(--bg)' }} />];
  const margin = { top: 8, right: 0, left: 6, bottom: 0 };
  return (
    <Card><H2>{title}</H2>
      {!some ? <p className="mt-2 text-mute">{empty}</p> : <>
        <div dir="ltr" className="mt-3 h-48" role="img" aria-label={`رسم بياني: ${title}. الأرقام في الجدول تحته.`}><ResponsiveContainer width="100%" height="100%">
          {line ? <LineChart data={rows} margin={{ ...margin, right: 6 }}>{axes}<Line dataKey="v" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--card)', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={!still()} /></LineChart>
            : <BarChart data={rows} margin={margin}>{axes}<Bar dataKey="v" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={!still()} /></BarChart>}
        </ResponsiveContainer></div>
        <details className="mt-3 text-sm"><summary className="min-h-8 cursor-pointer text-mute">الأرقام في جدول</summary><table className="mt-1 w-full"><thead className="sr-only"><tr><th>اليوم</th><th>{unit}</th></tr></thead><tbody>{filled.map((r, i) => <tr key={i} className="border-t border-line"><td className="py-2">{longDate(r.date)}</td><td className="text-end"><Num className="font-semibold">{r.v}</Num> {unit}</td></tr>)}</tbody></table></details>
      </>}
    </Card>);
}
const Tile = ({ l, v }: { l: string; v: ReactNode }) => <div className="rounded-3xl bg-card p-4"><p className="text-sm text-mute">{l}</p><Num className="text-3xl font-bold">{v}</Num></div>;

export default function Analytics() {
  const { sessions, activities, checkins, today } = useStore();
  const [days, setDays] = useState<7 | 30>(7);
  const d = useMemo(() => {
    const from = addDays(today, 1 - days), S = sessions.filter((s) => s.date >= from), A = activities.filter((a) => a.date >= from);
    return { pts: daily(S, A, checkins, today, days), tot: totals(S, A), speed: speedSeries(A).map<Row>((s) => ({ date: s.date, v: s.kmh })), ex: exerciseCounts(S) };
  }, [sessions, activities, checkins, today, days]);
  const top = d.ex[0]?.count ?? 1;
  return (
    <Page title="التحليل">
      <Choice hideLabel label="الفترة" cols={2} value={days} onChange={setDays} options={[{ v: 7, label: 'آخر 7 أيام' }, { v: 30, label: 'آخر 30 يومًا' }]} />
      <div className="grid grid-cols-2 gap-2.5"><Tile l="دقائق النشاط" v={d.tot.minutes} /><Tile l="المسافة (كم)" v={d.tot.km.toFixed(1)} /><Tile l="مرات النشاط" v={d.tot.sessions} /><Tile l="خطوات تمرين مكتملة" v={d.tot.exercises} /></div>
      <Chart title="دقائق النشاط" unit="دقيقة" rows={d.pts.map((p) => ({ date: p.date, v: p.minutes }))} empty="أكمل جلسة أو سجّل مشيًا حتى يظهر الرسم." />
      <Chart title="المسافات" unit="كم" rows={d.pts.map((p) => ({ date: p.date, v: p.km }))} empty="سجّل مسافة من صفحة المسجّل." />
      <Chart title="متوسط السرعة لكل نشاط" unit="كم/س" line rows={d.speed} empty="يظهر بعد أول نشاط فيه مسافة." />
      <Chart title="التعب اليومي" unit="من 10" line max={10} rows={d.pts.map((p) => ({ date: p.date, v: p.fatigue }))} empty="سجّل حالتك اليومية حتى يظهر." />
      <Card><H2>التمارين المكتملة</H2>{d.ex.length ? <ul className="mt-3 flex flex-col gap-3">{d.ex.map((e) => <li key={e.id}><div className="flex justify-between"><span>{nameOf(e.id)}</span><Num className="font-semibold">{e.count}</Num></div><div className="mt-1 h-2 rounded-full bg-bg"><div className="h-full rounded-full bg-accent" style={{ width: `${(e.count / top) * 100}%` }} /></div></li>)}</ul> : <p className="mt-2 text-mute">ما اكتمل أي تمرين في هذه الفترة.</p>}</Card>
      <H2>كل السجل</H2><History canDelete />
      <p className="text-sm text-mute">كل الأرقام من تسجيلك أنت. ما نعرض نسبة جاهزية لأن ما فيه طريقة موثوقة تحسبها من هذه البيانات.</p>
    </Page>
  );
}
