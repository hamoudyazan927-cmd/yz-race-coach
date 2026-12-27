import { useState } from 'react';
import type { TalkTest } from '../domain/types';
import { inRange, parseNum } from '../domain/input';
import { hrZones } from '../domain/engine';
import { useStore } from '../state/store';
import { Button, Choice, Field, Num, Scale, Sheet } from './kit';

export function EffortSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (e: { rpe: number; talk: TalkTest; hr: number | null }) => void }) {
  return <Sheet open={open} onClose={onClose} title="كيف مجهودك الآن؟"><Body onSave={onSave} /></Sheet>;
}
function Body({ onSave }: { onSave: (e: { rpe: number; talk: TalkTest; hr: number | null }) => void }) {
  const { profile } = useStore(), z = hrZones(profile?.age ?? null);
  const [rpe, setRpe] = useState<number | null>(null), [talk, setTalk] = useState<TalkTest | null>(null), [hr, setHr] = useState('');
  const n = parseNum(hr), err = n !== null && !inRange(n, 25, 250) ? 'اكتب رقمًا بين 25 و 250.' : null;
  return (
    <div className="flex flex-col gap-5">
      <Scale label="التعب (RPE)" value={rpe} onChange={setRpe} low="جالس" high="أقصى مجهود" />
      <Choice label="تقدر تتكلم؟" cols={3} value={talk} onChange={setTalk} options={[{ v: 'easy', label: 'براحة' }, { v: 'short', label: 'جمل قصيرة' }, { v: 'cannot', label: 'ما أقدر' }]} />
      <div><Field label="النبض (اختياري)" unit="نبضة/د" value={hr} onChange={setHr} error={err} mode="numeric" />{z && <p className="mt-1 text-sm text-mute">المجهود المتوسط لعمرك تقريبًا <Num>{z.moderateLow}–{z.moderateHigh}</Num>. هذا تقدير وليس قياسًا.</p>}</div>
      <Button big disabled={rpe === null || talk === null || !!err} onClick={() => rpe !== null && talk && onSave({ rpe, talk, hr: n })}>سجّل المجهود</Button>
    </div>
  );
}
