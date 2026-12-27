import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore, useToday } from '../state/store';
import { delKV, getKV, setKV, type LiveTrack } from '../storage/db';
import { addFix, breakTrack, emptyTrack } from '../domain/gps';
import { clock, formatPace, paceSecPerKm, speedKmh } from '../domain/pace';
import { inRange, parseNum } from '../domain/input';
import type { ActivityRecord, MoveMode } from '../domain/types';
import { openLocationSettings, watchLocation, type LocationError } from '../platform/location';
import { isNative, keepAwake } from '../platform/native';
import { speak } from '../platform/voice';
import { dateKey } from '../domain/dates';
import { Button, Card, Choice, Field, H2, Notice, Num, Page, Scale, Sheet } from '../ui/kit';
import { Icon } from '../ui/icons';
import { History } from '../ui/History';
import { StopAdvice } from '../ui/StopAdvice';
import { DecisionNote } from '../ui/DecisionNote';

const ERR: Record<LocationError, string> = {
  denied: 'إذن الموقع مرفوض. المؤقت شغّال، وتقدر تكتب المسافة بنفسك في النهاية. للتفعيل: إعدادات الآيفون، ثم الخصوصية، ثم خدمات الموقع.',
  unavailable: 'إشارة الموقع ضعيفة. جرّب مكانًا مكشوفًا. المؤقت مستمر.', unsupported: 'جهازك لا يدعم تحديد الموقع هنا. اكتب المسافة بنفسك في النهاية.',
};
const elapsedOf = (l: LiveTrack, now: number) => l.elapsedMs + (l.runningSince ? Math.max(0, now - l.runningSince) : 0);

export function Tracker() {
  const { saveActivity, refresh, settings } = useStore(), { decision } = useToday();
  const [live, setLive] = useState<LiveTrack | null>(null), [now, setNow] = useState(Date.now()), [err, setErr] = useState<LocationError | null>(null), [acc, setAcc] = useState<number | null>(null);
  const [review, setReview] = useState(false), [manual, setManual] = useState(false), [sos, setSos] = useState(false), [drop, setDrop] = useState(false), [rpe, setRpe] = useState<number | null>(null), [dist, setDist] = useState('');
  const ref = useRef<LiveTrack | null>(null), km = useRef(0), voice = useRef(settings.voice); voice.current = settings.voice;
  const put = useCallback((l: LiveTrack, save = true) => { const v = { ...l, savedAt: Date.now() }; ref.current = v; setLive(v); if (save) void setKV('liveTrack', v); }, []);
  useEffect(() => { let on = true; void getKV('liveTrack').then((l) => { if (on && l) { const v: LiveTrack = { ...l, elapsedMs: elapsedOf(l, l.savedAt), runningSince: null, track: breakTrack(l.track) }; ref.current = v; km.current = Math.floor(v.track.distanceM / 1000); setLive(v); } }); return () => { on = false; }; }, []);

  const running = !!live?.runningSince;
  useEffect(() => {
    if (!running) return;
    void keepAwake(true);
    let saved = 0;
    const stop = watchLocation((f) => {
      const l = ref.current; if (!l?.runningSince) return;
      setErr(null); setAcc(f.accuracy);
      const track = addFix(l.track, f), n = Date.now(), save = n - saved > 4000; if (save) saved = n;
      put({ ...l, track }, save);
      const k = Math.floor(track.distanceM / 1000);
      if (k > km.current) { km.current = k; const p = formatPace(paceSecPerKm(track.distanceM, elapsedOf(l, n) / 1000)).split(':'); speak(`قطعت ${k} كيلومتر. متوسطك ${p[0]} دقيقة و ${Number(p[1])} ثانية للكيلومتر.`, voice.current); }
    }, setErr);
    const t = setInterval(() => { setNow(Date.now()); const l = ref.current; if (l && Date.now() - l.savedAt > 4000) put(l); }, 500);
    return () => { stop(); clearInterval(t); void keepAwake(false); };
  }, [running, put]);

  const start = () => { const t = Date.now(); km.current = 0; setErr(null); setAcc(null); setNow(t); put({ id: crypto.randomUUID(), date: dateKey(), startedAt: t, track: emptyTrack(), elapsedMs: 0, runningSince: t, savedAt: t }); };
  const pause = () => { const l = ref.current; if (l) put({ ...l, elapsedMs: elapsedOf(l, Date.now()), runningSince: null, track: breakTrack(l.track) }); };
  const clear = async () => { ref.current = null; setLive(null); setReview(false); setDrop(false); setRpe(null); setDist(''); await delKV('liveTrack'); await refresh(); };
  const sec = live ? elapsedOf(live, now) / 1000 : 0, m = live?.track.distanceM ?? 0, noGps = m < 50, typed = parseNum(dist);
  const typedErr = typed !== null && (!inRange(typed, 0.05, 100) || (typed * 1000) / Math.max(1, sec) > 7) ? 'المسافة غير منطقية لهذه المدة.' : null;
  const save = async () => {
    if (!live) return;
    const s = Math.round(live.elapsedMs / 1000), t = live.track, d = noGps ? (typed ?? 0) * 1000 : t.distanceM, run = noGps && d / Math.max(1, s) >= 2;
    await saveActivity({ id: live.id, date: live.date, startedAt: live.startedAt, source: noGps ? 'manual' : 'gps', distanceM: Math.round(d), durationSec: s, walkM: Math.round(noGps ? (run ? 0 : d) : t.walkM), runM: Math.round(noGps ? (run ? d : 0) : t.runM), walkSec: Math.round(noGps ? (run ? 0 : s) : t.walkSec), runSec: Math.round(noGps ? (run ? s : 0) : t.runSec), rpe });
    await clear();
  };
  const v = speedKmh(m, sec);

  if (review && live) return (
    <Page title="ملخص المسافة">
      <Stats m={noGps && typed && !typedErr ? typed * 1000 : m} sec={live.elapsedMs / 1000} walk={live.track.walkM} run={live.track.runM} />
      {live.track.gapSec > 0 && <Notice>انقطعت الإشارة <Num>{clock(live.track.gapSec)}</Num>، وما حسبنا مسافتها. المسافة الفعلية قد تكون أكبر.</Notice>}
      {noGps && <Card><Field label="المسافة" unit="كم" value={dist} onChange={setDist} error={typedErr} /><p className="mt-2 text-sm text-mute">ما وصلتنا بيانات موقع كافية. اكتب المسافة إن عرفتها، أو اتركها فارغة.</p></Card>}
      <Card><Scale label="التعب (اختياري)" value={rpe} onChange={setRpe} low="مرتاح" high="أقصى مجهود" /></Card>
      <Button big disabled={!!typedErr} onClick={() => void save()}>احفظ النشاط</Button>
      <div className="grid grid-cols-2 gap-3"><Button kind="soft" onClick={() => { setReview(false); }}>رجوع للتسجيل</Button><Button kind="danger" onClick={() => setDrop(true)}>تجاهل النشاط</Button></div>
      <Sheet open={drop} onClose={() => setDrop(false)} title="تتجاهل هذا النشاط؟"><p className="mb-4 text-mute">ما بينحفظ شيء منه.</p><div className="grid grid-cols-2 gap-3"><Button kind="soft" onClick={() => setDrop(false)}>إلغاء</Button><Button kind="danger" onClick={() => void clear()}>تجاهل</Button></div></Sheet>
    </Page>);
  return (
    <Page title="مسجّل المشي والجري">
      {live ? <>
        <Card className="text-center"><Num className="text-7xl font-bold leading-none">{(m / 1000).toFixed(2)}</Num><p className="mt-1 text-mute">كيلومتر</p>
          <dl className="mt-5 grid grid-cols-3 gap-2"><Stat l="المدة" v={clock(sec)} /><Stat l="Pace د/كم" v={formatPace(paceSecPerKm(m, sec))} /><Stat l="السرعة كم/س" v={v === null ? '--' : v.toFixed(1)} /></dl>
          <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4"><Stat l="مشي (كم)" v={(live.track.walkM / 1000).toFixed(2)} /><Stat l="جري (كم)" v={(live.track.runM / 1000).toFixed(2)} /></dl></Card>
        {running && (err ? <Notice icon="alert">{ERR[err]}{err === 'denied' && isNative && <button type="button" className="mt-1 block min-h-11 font-bold underline" onClick={openLocationSettings}>افتح الإعدادات</button>}</Notice> : <p className="text-center text-sm text-mute">{acc === null ? 'ننتظر إشارة الموقع…' : acc > 30 ? 'الإشارة ضعيفة، ننتظر دقة أفضل.' : <>دقة الموقع <Num>{Math.round(acc)}</Num> متر</>}</p>)}
        <div className="grid grid-cols-2 gap-3"><Button big className="!min-h-20" onClick={() => { const t = Date.now(); setNow(t); if (running) pause(); else put({ ...live, runningSince: t }); }}><Icon name={running ? 'pause' : 'play'} />{running ? 'إيقاف مؤقت' : 'استئناف'}</Button><Button big kind="soft" className="!min-h-20" onClick={() => { if (running) pause(); setReview(true); }}><Icon name="stop" />إنهاء</Button></div>
        <Button big kind="danger" onClick={() => { if (running) pause(); setSos(true); }}><Icon name="alert" />مو بخير</Button>
        {!isNative && running && <Notice>أبقِ الشاشة مفتوحة. نسخة الويب ما تسجل الموقع والشاشة مقفلة. نسخة IPA مجهّزة للتسجيل في الخلفية.</Notice>}
      </> : <>
        <DecisionNote d={decision} />
        <p className="text-mute">نسجّل مسافتك ووقتك، ونفرّق بين المشي والجري من سرعتك. موقعك يُستخدم داخل جهازك لحساب المسافة فقط، وما نحفظ خريطة مسارك.</p>
        <Button big className="!min-h-24 text-xl" disabled={decision.mode === 'stop'} onClick={start}><Icon name="play" size={30} />ابدأ التسجيل</Button>
        <Button kind="soft" onClick={() => setManual(true)}><Icon name="plus" />أضف نشاطًا يدويًا</Button>
        <H2>السجل</H2><History canDelete />
      </>}
      <Sheet open={sos} onClose={() => setSos(false)} title="خذ راحتك"><StopAdvice list /><Button kind="ghost" className="mt-3 w-full" onClick={() => setSos(false)}>رجوع</Button></Sheet>
      <Sheet open={manual} onClose={() => setManual(false)} title="نشاط يدوي"><Manual onSave={async (a) => { await saveActivity(a); setManual(false); }} /></Sheet>
    </Page>
  );
}
const Stat = ({ l, v }: { l: string; v: string }) => <div className="flex flex-col-reverse"><dt className="text-sm text-mute">{l}</dt><dd><Num className="text-2xl font-bold">{v}</Num></dd></div>;
function Stats({ m, sec, walk, run }: { m: number; sec: number; walk: number; run: number }) {
  return <Card><dl className="grid grid-cols-2 gap-x-3 gap-y-5"><Stat l="المسافة (كم)" v={(m / 1000).toFixed(2)} /><Stat l="المدة" v={clock(sec)} /><Stat l="Pace د/كم" v={formatPace(paceSecPerKm(m, sec))} /><Stat l="متوسط السرعة كم/س" v={speedKmh(m, sec)?.toFixed(1) ?? '--'} /><Stat l="مشي (كم)" v={(walk / 1000).toFixed(2)} /><Stat l="جري (كم)" v={(run / 1000).toFixed(2)} /></dl></Card>;
}
function Manual({ onSave }: { onSave: (a: ActivityRecord) => Promise<void> }) {
  const [mode, setMode] = useState<MoveMode>('walk'), [d, setD] = useState(''), [t, setT] = useState(''), [rpe, setRpe] = useState<number | null>(null), [tried, setTried] = useState(false);
  const km = parseNum(d), min = parseNum(t), dOk = inRange(km, 0.05, 100), tOk = inRange(min, 1, 1440), fast = dOk && tOk && km / (min / 60) > 25;
  const save = async () => { if (!dOk || !tOk || fast) { setTried(true); return; } const m = Math.round(km * 1000), s = Math.round(min * 60), w = mode === 'walk'; await onSave({ id: crypto.randomUUID(), date: dateKey(), startedAt: Date.now(), source: 'manual', distanceM: m, durationSec: s, walkM: w ? m : 0, runM: w ? 0 : m, walkSec: w ? s : 0, runSec: w ? 0 : s, rpe }); };
  return <div className="flex flex-col gap-4"><Choice label="النوع" cols={2} value={mode} onChange={setMode} options={[{ v: 'walk', label: 'مشي' }, { v: 'run', label: 'جري' }]} /><div className="grid grid-cols-2 gap-3"><Field label="المسافة" unit="كم" value={d} onChange={setD} error={tried && !dOk ? 'من 0.05 إلى 100.' : null} /><Field label="المدة" unit="دقيقة" value={t} onChange={setT} error={tried && !tOk ? 'من 1 إلى 1440.' : null} /></div>{tried && fast && <p className="text-sm text-danger">السرعة غير منطقية. راجع الرقمين.</p>}{dOk && tOk && !fast && <p className="text-mute">Pace <Num>{formatPace(paceSecPerKm(km * 1000, min * 60))}</Num> د/كم</p>}<Scale label="التعب (اختياري)" value={rpe} onChange={setRpe} low="مرتاح" high="أقصى مجهود" /><Button big onClick={() => void save()}>احفظ النشاط</Button></div>;
}
