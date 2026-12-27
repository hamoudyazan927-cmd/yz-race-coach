import { useState } from 'react';
import { useStore } from '../state/store';
import { longDate } from '../domain/dates';
import { clock, formatPace, paceSecPerKm } from '../domain/pace';
import { Button, Card, Num, Sheet } from './kit';
import { Icon } from './icons';

const END = { completed: 'مكتملة', 'ended-early': 'انتهت مبكرًا', 'fatigue-stop': 'توقفت بسبب التعب', 'symptom-stop': 'توقفت بسبب عرض مقلق' };
export function History({ limit, canDelete }: { limit?: number; canDelete?: boolean }) {
  const { sessions, activities, removeSession, removeActivity } = useStore();
  const [ask, setAsk] = useState<{ id: string; type: 's' | 'a' } | null>(null);
  const all = [...sessions.map((s) => ({ type: 's' as const, at: s.startedAt, s })), ...activities.map((a) => ({ type: 'a' as const, at: a.startedAt, a }))].sort((x, y) => y.at - x.at).slice(0, limit);
  if (!all.length) return <Card><p className="text-mute">ما فيه نشاط مسجّل إلى الآن. أول جلسة تكملها بتظهر هنا.</p></Card>;
  return (<>
    <ul className="divide-y divide-line rounded-3xl bg-card px-5">{all.map((r) => (
      <li key={r.type === 's' ? r.s.id : r.a.id} className="flex items-center gap-3 py-3.5">
        <Icon name={r.type === 's' ? 'check' : 'track'} className="shrink-0 text-mute" />
        {r.type === 's' ? <div className="min-w-0 grow"><p className="font-semibold">{r.s.title}</p><p className="text-sm text-mute">{longDate(r.s.date)}، <Num>{clock(r.s.activeSec)}</Num>، {END[r.s.end]}</p></div>
          : <div className="min-w-0 grow"><p className="font-semibold"><Num>{(r.a.distanceM / 1000).toFixed(2)}</Num> كم {r.a.runM > r.a.walkM ? 'جري' : 'مشي'}</p><p className="text-sm text-mute">{longDate(r.a.date)}، <Num>{clock(r.a.durationSec)}</Num>، <Num>{formatPace(paceSecPerKm(r.a.distanceM, r.a.durationSec))}</Num> د/كم{r.a.source === 'manual' ? '، يدوي' : ''}</p></div>}
        {canDelete && <button type="button" aria-label="حذف" onClick={() => setAsk({ type: r.type, id: r.type === 's' ? r.s.id : r.a.id })} className="grid size-11 shrink-0 place-items-center text-mute"><Icon name="trash" size={20} /></button>}
      </li>))}</ul>
    <Sheet open={!!ask} onClose={() => setAsk(null)} title="تحذف هذا السجل؟"><p className="mb-4 text-mute">الحذف نهائي ولا يمكن التراجع عنه.</p><div className="grid grid-cols-2 gap-3"><Button kind="soft" onClick={() => setAsk(null)}>إلغاء</Button><Button kind="danger" onClick={() => { if (ask) void (ask.type === 's' ? removeSession(ask.id) : removeActivity(ask.id)); setAsk(null); }}>احذف السجل</Button></div></Sheet>
  </>);
}
