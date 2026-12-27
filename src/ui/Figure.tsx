import { useEffect, useState } from 'react';
import { draw, duration, FLOOR, isFront, POSTER, type Pt } from './rig';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const Line = ({ p, w, c, o = 1 }: { p: Pt[]; w: number; c: string; o?: number }) => <polyline points={p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;

export function Figure({ id, play = false, label, className = '' }: { id: string; play?: boolean; label?: string; className?: string }) {
  const [t, setT] = useState(POSTER[id] ?? 0);
  useEffect(() => {
    if (!play || reduced()) { setT(POSTER[id] ?? 0); return; }
    let raf = 0, start: number | null = null; const ms = duration(id);
    const loop = (now: number) => { start ??= now; setT(((now - start) / ms) % 1); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [id, play]);
  const d = draw(id, t), far = isFront(id) ? 1 : 0.42;
  return (
    <svg viewBox="12 8 176 178" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <line x1="26" x2="178" y1={FLOOR + 2} y2={FLOOR + 2} stroke="var(--line)" strokeWidth="3" strokeLinecap="round" />
      {d.wall && <line x1={d.wall} x2={d.wall} y1="34" y2={FLOOR} stroke="var(--line)" strokeWidth="5" strokeLinecap="round" />}
      {d.box && <rect x={d.box.x} y={d.box.y} width={d.box.w} height={d.box.h + 2} rx="3" fill="var(--line)" />}
      <Line p={d.far.arm} w={7} c="var(--accent)" o={far} /><Line p={d.far.leg} w={10} c="var(--accent)" o={far} /><Line p={d.far.foot} w={7} c="var(--accent)" o={far} />
      <Line p={[d.pelvis, d.neck]} w={17} c="var(--ink)" /><circle cx={d.head[0]} cy={d.head[1]} r="10" fill="var(--ink)" />
      <Line p={d.near.leg} w={10} c="var(--accent)" /><Line p={d.near.foot} w={7} c="var(--accent)" /><Line p={d.near.arm} w={7} c="var(--accent)" />
    </svg>
  );
}
