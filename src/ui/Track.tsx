import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export type LaneState = 'done' | 'today' | 'missed' | 'next';
const LW = 9, GAP = 3, W = 340, H = 232;
/** Running track seen from above: one lane per plan day. A lane is filled only by a completed session. */
export function Track({ lanes, children }: { lanes: LaneState[]; children: ReactNode }) {
  const word = { done: 'مكتمل', today: 'اليوم', missed: 'فات', next: 'قادم' };
  return (
    <div className="relative mx-auto w-full max-w-md">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={lanes.map((l, i) => `اليوم ${i + 1}: ${word[l]}`).join('، ')}>
        {lanes.map((l, i) => {
          const o = LW / 2 + 1 + i * (LW + GAP), x = o, y = o, w = W - 2 * o, h = H - 2 * o, r = h / 2, cx = W / 2;
          const d = `M${cx} ${y}H${x + r}A${r} ${r} 0 0 0 ${x + r} ${y + h}H${x + w - r}A${r} ${r} 0 0 0 ${x + w - r} ${y}Z`;
          return (
            <g key={i}>
              <path d={d} fill="none" stroke="var(--line)" strokeWidth={LW} opacity={l === 'missed' ? 0.45 : 1} />
              {l === 'today' && <path d={d} fill="none" stroke="var(--accent)" strokeWidth={LW} strokeDasharray="1 9" opacity=".75" />}
              {l === 'done' && <motion.path d={d} fill="none" stroke="var(--accent)" strokeWidth={LW} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: i * 0.12, ease: 'easeOut' }} />}
              <rect x={cx - 8} y={y - LW / 2} width="16" height={LW} fill="var(--card)" />
              <text x={cx} y={y + 3.4} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={l === 'today' || l === 'done' ? 'var(--accent)' : 'var(--mute)'}>{i + 1}</text>
            </g>);
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center pt-1 text-center">{children}</div>
    </div>
  );
}
