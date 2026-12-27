import { useState } from 'react';
import { useStore } from '../state/store';
import { go } from '../state/router';
import { CHECKLIST, checkCutoff, PAIN_FLAGS } from '../domain/race';
import { longDate, timeOf } from '../domain/dates';
import { formatPace } from '../domain/pace';
import { inRange, parseNum } from '../domain/input';
import { Button, Card, Field, H2, Notice, Num, Page } from '../ui/kit';
import { Icon } from '../ui/icons';
import { StopAdvice } from '../ui/StopAdvice';

const V = { 'no-data': '', 'faster-than-needed': 'متوسطك المسجّل أسرع من المطلوب، لكن المسافة الطويلة والحر يبطئونك.', close: 'متوسطك قريب جدًا من الحد. أي توقف قد يخرجك من الوقت.', 'slower-than-needed': 'متوسطك المسجّل أبطأ من المطلوب. اسأل المنظم عن مسافة أقصر أو عن نقاط الخروج.' };
export function RaceDay() {
  const { profile, saveProfile, activities, checklist, saveChecklist } = useStore();
  const [cut, setCut] = useState(profile?.cutoffMin ? String(profile.cutoffMin) : '');
  if (!profile) return null;
  const n = parseNum(cut), err = n !== null && !inRange(n, 10, 1440) ? 'اكتب دقائق بين 10 و 1440.' : null, saved = n === profile.cutoffMin;
  const r = profile.cutoffMin ? checkCutoff(profile.raceKm, profile.cutoffMin, activities) : null;
  const flip = (id: string) => void saveChecklist(checklist.includes(id) ? checklist.filter((x) => x !== id) : [...checklist, id]);
  return (
    <Page title="يوم السباق">
      <Card><p className="text-lg font-bold">{longDate(profile.raceAt.slice(0, 10))}، <Num>{profile.raceKm}</Num> كم</p><p className="text-mute">البداية {timeOf(profile.raceAt)}</p></Card>
      <Notice>ما نقدر نضمن إنك تكمل السباق، وخمسة أيام ما تكفي للاستعداد له. المشي كامل المسافة أو الانسحاب قرار سليم.</Notice>

      <Card className="flex flex-col gap-3"><H2>الحد الزمني</H2><p className="text-sm text-mute">خذ الرقم من منظم السباق.</p>
        <div className="flex items-start gap-3"><div className="grow"><Field label="الحد" unit="دقيقة" value={cut} onChange={setCut} error={err} /></div><Button className="mt-8" kind="soft" disabled={!!err || saved} onClick={() => void saveProfile({ ...profile, cutoffMin: n })}>{saved && n ? 'محفوظ' : 'احفظ'}</Button></div>
        {r && <div className="rounded-2xl bg-bg p-4 leading-8"><p>المطلوب بالمتوسط: <Num className="font-bold">{formatPace(r.neededPace)}</Num> د/⁠كم أو أسرع، شاملًا الوقفات.</p>
          {r.ownPace === null || r.arithmeticMin === null ? <p className="text-mute">ما عندنا نشاط مسجّل لك بطول 1 كم أو أكثر، فما نقدر نقارن.</p> : <><p>متوسطك في <Num>{r.ownKm.toFixed(1)}</Num> كم مسجّلة: <Num className="font-bold">{formatPace(r.ownPace)}</Num> د/⁠كم. حسابيًا يعني <Num>{Math.round(r.arithmeticMin)}</Num> دقيقة.</p><p className="font-semibold">{V[r.verdict]}</p><p className="text-sm text-mute">هذا ضرب بسيط وليس توقعًا لنتيجتك.</p></>}</div>}
      </Card>

      <Card><div className="flex items-baseline justify-between"><H2>التجهيزات</H2><span className="text-sm text-mute"><Num>{checklist.length}</Num> من <Num>{CHECKLIST.length}</Num></span></div>
        <ul className="mt-2 divide-y divide-line">{CHECKLIST.map((c) => { const on = checklist.includes(c.id); return <li key={c.id}><button type="button" role="checkbox" aria-checked={on} onClick={() => flip(c.id)} className="flex min-h-14 w-full items-center gap-3 py-2 text-start"><span className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 ${on ? 'border-accent bg-accent text-on-accent' : 'border-mute'}`}>{on && <Icon name="check" size={18} />}</span><span><span className={`block font-medium ${on ? 'text-mute line-through' : ''}`}>{c.label}</span>{c.hint && <span className="block text-sm text-mute">{c.hint}</span>}</span></button></li>; })}</ul></Card>

      <Card className="flex flex-col gap-3"><H2>الإحماء</H2><p className="text-mute">ست دقائق خفيفة قبل البداية. إذا كان الجو حارًا، قصّره وابقَ في الظل.</p><Button onClick={() => go('workout/race-warmup')}><Icon name="play" />ابدأ الإحماء</Button></Card>

      <Card><H2>استراتيجية المشي والراحة</H2><ol className="mt-3 flex list-decimal flex-col gap-3 ps-6">
        <li><b>قف في الخلف.</b> الزحمة في المقدمة تسحبك لسرعة ما تناسبك.</li><li><b>امشِ من البداية.</b> أول كيلومترين أبطأ مما تحس إنك تقدر عليه.</li><li><b>اختبر كلامك.</b> إذا ما قدرت تقول جملة كاملة، أبطئ فورًا.</li><li><b>هدّئ بشكل متكرر.</b> دقيقتان مريحتان ثم دقيقة هادئة، مثل ما تدربت.</li><li><b>اشرب حسب عطشك</b> في نقاط الماء، وامشِ وأنت تشرب.</li><li><b>قيّم نفسك كل كيلومترين.</b> تعب 7 من 10 أو أكثر يعني مشي هادئ أو توقف.</li></ol><Button kind="soft" className="mt-4 w-full" onClick={() => go('track')}><Icon name="track" />سجّل مسافة السباق</Button></Card>

      <H2>متى توقف فورًا</H2><StopAdvice list /><p className="text-sm text-mute">{PAIN_FLAGS}</p>
    </Page>
  );
}
