import { useState } from 'react';
import { useStore } from '../state/store';
import { go } from '../state/router';
import type { CheckIn } from '../domain/types';
import { inRange, parseNum } from '../domain/input';
import { Button, Card, Choice, Field, Page, Scale, Toggle } from '../ui/kit';
import { StopAdvice } from '../ui/StopAdvice';

export function CheckInScreen({ next }: { next?: string }) {
  const { checkins, today, saveCheckIn } = useStore();
  const old = checkins.find((c) => c.date === today);
  const [fatigue, setFatigue] = useState<number | null>(old?.fatigue ?? null), [soreness, setSoreness] = useState<number | null>(old?.soreness ?? null), [sleep, setSleep] = useState<CheckIn['sleep'] | null>(old?.sleep ?? null);
  const [joint, setJoint] = useState(old?.jointPain ?? false), [ill, setIll] = useState(old?.ill ?? false), [red, setRed] = useState(old?.redFlag ?? false), [hr, setHr] = useState(old?.restingHr ? String(old.restingHr) : ''), [tried, setTried] = useState(false);
  const n = parseNum(hr), hrErr = n !== null && !inRange(n, 25, 220) ? 'اكتب رقمًا بين 25 و 220.' : null;
  const save = async () => {
    if (fatigue === null || soreness === null || sleep === null || hrErr) { setTried(true); return; }
    await saveCheckIn({ date: today, fatigue, soreness, sleep, jointPain: joint, ill, redFlag: red, restingHr: n, at: Date.now() });
    go(next && !red && !ill ? `workout/${next}` : '', true);
  };
  return (
    <Page title="كيف حالتك اليوم؟" back="">
      <Card><Toggle label="عندي عرض مقلق" hint="ألم صدر، دوخة شديدة، إغماء، أو ضيق نفس غير معتاد" on={red} onChange={setRed} /></Card>
      {red && <StopAdvice />}
      <Card className="flex flex-col gap-6">
        <Scale label="التعب العام" value={fatigue} onChange={setFatigue} low="مرتاح" high="منهك" />
        <Scale label="ألم العضلات" value={soreness} onChange={setSoreness} low="لا يوجد" high="شديد جدًا" />
        <Choice label="نومك أمس" value={sleep} onChange={setSleep} cols={3} options={[{ v: 1, label: 'سيئ جدًا' }, { v: 2, label: 'ضعيف' }, { v: 3, label: 'عادي' }, { v: 4, label: 'جيد' }, { v: 5, label: 'ممتاز' }]} />
      </Card>
      <Card className="divide-y divide-line"><Toggle label="ألم حاد أو في مفصل" on={joint} onChange={setJoint} /><Toggle label="مرض أو حرارة" on={ill} onChange={setIll} /></Card>
      <Card><Field label="نبض الراحة (اختياري)" unit="نبضة/د" value={hr} onChange={setHr} error={hrErr} mode="numeric" /></Card>
      {tried && <p role="alert" className="text-danger">أكمل التعب وألم العضلات والنوم أولًا.</p>}
      <Button big onClick={() => void save()}>احفظ</Button>
    </Page>
  );
}
