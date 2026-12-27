import type { Decision } from '../domain/engine';
import { Notice } from './kit';
const T = { planned: '', reduced: 'قصّرنا جلسة اليوم', recovery: 'اليوم استشفاء فقط', stop: 'لا تدريب اليوم' };
export function DecisionNote({ d }: { d: Decision }) {
  if (d.mode === 'planned' || !d.reasons.length) return null;
  return <Notice tone={d.mode === 'stop' ? 'danger' : 'calm'} icon={d.mode === 'stop' ? 'alert' : 'info'}><p className="font-bold">{T[d.mode]}</p><p>{d.mode === 'stop' ? d.reasons.join(' ') : `السبب: ${d.reasons.join('، ')}.`}</p></Notice>;
}
