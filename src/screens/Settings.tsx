import { useRef, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, exportBackup } from '../storage/db';
import { useStore } from '../state/store';
import { parseBackup, type Backup } from '../domain/backup';
import { dateKey } from '../domain/dates';
import { parseNum } from '../domain/input';
import { hasArabicVoice, speak, voiceSupported } from '../platform/voice';
import { isNative, saveFile } from '../platform/native';
import { Button, Card, Choice, Field, H2, Notice, Num, Page, Sheet, Toggle } from '../ui/kit';
import { checkNum } from './Onboarding';

const SOURCES: [string, string][] = [
  ['CDC: قياس شدة المجهود واختبار الكلام', 'https://www.cdc.gov/physical-activity-basics/measuring/index.html'], ['AHA: نطاقات نبض القلب', 'https://www.heart.org/en/healthy-living/fitness/fitness-basics/target-heart-rates'],
  ['NHS: أعراض النوبة القلبية', 'https://www.nhs.uk/conditions/heart-attack/symptoms/'], ['NHS: الإجهاد الحراري وضربة الشمس', 'https://www.nhs.uk/conditions/heat-exhaustion-heatstroke/'],
  ['NHS: الإحماء', 'https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/'], ['NHS: برنامج Couch to 5K', 'https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/'],
];
export function SettingsScreen() {
  const s = useStore(), p = s.profile!;
  const [f, setF] = useState({ name: p.name, h: p.heightCm ? String(p.heightCm) : '', w: p.weightKg ? String(p.weightKg) : '', age: p.age ? String(p.age) : '', date: p.raceAt.slice(0, 10), time: p.raceAt.slice(11), km: String(p.raceKm) });
  const [msg, setMsg] = useState<ReactNode>(null), [bad, setBad] = useState(''), [ask, setAsk] = useState<'wipe' | Backup | null>(null), file = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setMsg(null); };
  const e = { h: checkNum(f.h, 80, 250), w: checkNum(f.w, 25, 350), age: checkNum(f.age, 10, 100), km: checkNum(f.km, 1, 100, true), date: !f.date || !f.time ? 'اختر التاريخ والوقت.' : null };
  const save = async () => { if (Object.values(e).some(Boolean)) return; await s.saveProfile({ ...p, name: f.name.trim().slice(0, 60), heightCm: parseNum(f.h), weightKg: parseNum(f.w), age: parseNum(f.age), raceAt: `${f.date}T${f.time}`, raceKm: parseNum(f.km) as number }); setMsg('انحفظت بياناتك.'); };
  const S = s.settings;
  const pick = async (x: File | undefined) => { setBad(''); if (!x) return; try { if (x.size > 20e6) throw new Error('الملف كبير جدًا.'); setAsk(parseBackup(await x.text())); } catch (er) { setBad(er instanceof Error ? er.message : 'تعذّرت قراءة الملف.'); } if (file.current) file.current.value = ''; };
  return (
    <Page title="الإعدادات" back="">
      <Card className="flex flex-col gap-4"><H2>بياناتك والسباق</H2><Field label="الاسم" mode="text" value={f.name} onChange={set('name')} />
        <div className="grid grid-cols-3 gap-3"><Field label="الطول" unit="سم" value={f.h} onChange={set('h')} error={e.h} /><Field label="الوزن" unit="كجم" value={f.w} onChange={set('w')} error={e.w} /><Field label="العمر" value={f.age} onChange={set('age')} error={e.age} mode="numeric" /></div>
        <div className="grid grid-cols-2 gap-3"><Field label="تاريخ السباق" type="date" value={f.date} onChange={set('date')} error={e.date} /><Field label="البداية" type="time" value={f.time} onChange={set('time')} /></div><Field label="المسافة" unit="كم" value={f.km} onChange={set('km')} error={e.km} />
        <Button onClick={() => void save()} disabled={Object.values(e).some(Boolean)}>احفظ البيانات</Button>{msg && <p role="status" className="text-center text-ok">{msg}</p>}</Card>
      <Card className="flex flex-col gap-3"><Choice label="المظهر" cols={3} value={S.theme} onChange={(theme) => void s.saveSettings({ ...S, theme })} options={[{ v: 'system', label: 'تلقائي' }, { v: 'light', label: 'فاتح' }, { v: 'dark', label: 'داكن' }]} />
        <div className="divide-y divide-line"><Toggle label="الإرشادات الصوتية" hint={voiceSupported ? undefined : 'غير مدعومة في هذا المتصفح'} on={S.voice} onChange={(voice) => void s.saveSettings({ ...S, voice })} /><Toggle label="الاهتزاز" on={S.haptics} onChange={(haptics) => void s.saveSettings({ ...S, haptics })} /></div>
        {voiceSupported && <Button kind="soft" onClick={() => { speak('جاهز للتدريب. امشِ بإيقاع تقدر تتكلم معه.', true); setTimeout(() => { if (hasArabicVoice() === false) setBad('ما لقينا صوتًا عربيًا في جهازك. نزّله من إعدادات الآيفون، ثم تسهيلات الاستخدام، ثم المحتوى المنطوق.'); }, 400); }}>جرّب الصوت</Button>}</Card>
      {bad && <Notice tone="danger" icon="alert">{bad}</Notice>}
      <Card className="flex flex-col gap-3"><H2>بياناتك في جهازك فقط</H2><p className="text-sm text-mute">ما نرسل شيئًا لأي خادم، وما فيه حسابات ولا تتبع. حذف التطبيق يحذف بياناتك، فخذ نسخة احتياطية.</p>
        <Button kind="soft" onClick={() => void exportBackup().then((b) => saveFile(`race-coach-${dateKey()}.json`, JSON.stringify(b, null, 1))).catch(() => { /* share sheet dismissed */ })}>صدّر نسخة احتياطية</Button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="ملف النسخة الاحتياطية" onChange={(x) => void pick(x.target.files?.[0])} /><Button kind="soft" onClick={() => file.current?.click()}>استعد من نسخة</Button><Button kind="danger" onClick={() => setAsk('wipe')}>احذف كل بياناتي</Button></Card>
      {!isNative && <Card><H2>ثبّته على الآيفون</H2><ol className="mt-2 list-decimal ps-6 leading-8"><li>افتح الصفحة في Safari.</li><li>اضغط زر المشاركة.</li><li>اختر «إضافة إلى الشاشة الرئيسية».</li></ol></Card>}
      <Card><H2>المصادر</H2><ul className="mt-2 leading-9">{SOURCES.map(([t, u]) => <li key={u}><a className="text-calm underline" href={u} target="_blank" rel="noreferrer">{t}</a></li>)}</ul><p className="mt-3 text-sm text-mute">التطبيق إرشادي ولا يغني عن طبيب. الإصدار <Num>1.0.0</Num></p></Card>
      <Sheet open={!!ask} onClose={() => setAsk(null)} title={ask === 'wipe' ? 'تحذف كل بياناتك؟' : 'تستبدل بياناتك الحالية؟'}>
        <p className="mb-4 text-mute">{ask === 'wipe' ? 'نحذف ملفك وجلساتك ومسافاتك من هذا الجهاز نهائيًا.' : ask ? <>النسخة فيها <Num>{ask.sessions.length}</Num> جلسة و <Num>{ask.activities.length}</Num> نشاط. بتحل محل كل بياناتك الحالية.</> : ''}</p>
        <div className="grid grid-cols-2 gap-3"><Button kind="soft" onClick={() => setAsk(null)}>إلغاء</Button><Button kind="danger" onClick={() => { const a = ask; setAsk(null); void (a === 'wipe' ? s.wipe() : a ? s.restore({ ...a, settings: { ...DEFAULT_SETTINGS, ...a.settings } }) : Promise.resolve()).then(() => { window.location.hash = '#/'; }); }}>{ask === 'wipe' ? 'احذف الكل' : 'استبدل'}</Button></div></Sheet>
    </Page>
  );
}
