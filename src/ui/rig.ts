/**
 * Original procedural animations for the exercise library (no third-party media).
 * A small two-bone IK rig: poses give the pelvis, both feet and the arms; knees are solved, so
 * planted feet never slide. Units are SVG px in a 200×200 box, heights measured from the floor.
 */
type Foot = readonly [x: number, h: number, pitch: number];
interface Pose { p: readonly [x: number, h: number]; R: Foot; L: Foot; T?: number; SR?: number; ER?: number; SL?: number; EL?: number }
interface Clip { view: 'side' | 'front'; ms: number; keys: readonly (readonly [t: number, pose: Pose])[]; box?: readonly [x: number, w: number, h: number]; wall?: number }
export type Pt = [number, number];
export interface Drawing { head: Pt; neck: Pt; pelvis: Pt; near: { leg: Pt[]; foot: Pt[]; arm: Pt[] }; far: { leg: Pt[]; foot: Pt[]; arm: Pt[] }; box?: { x: number; y: number; w: number; h: number }; wall?: number; shadow: { x: number; w: number } }

export const FLOOR = 178;
const CX = 100, THIGH = 37, SHIN = 36, TORSO = 44, UP = 23, FORE = 21, ANKLE = 5, STAND = 77.6;
const s0: Foot = [0, 0, 0];
const stand: Pose = { p: [0, STAND], R: s0, L: s0 };
const walk = (stride: number, arm: number): Clip['keys'] => [
  [0, { p: [0, 73], T: 3, R: [stride, 0, -14], L: [-stride, 5, 30], SR: -arm, SL: arm, ER: 14, EL: 26 }],
  [0.25, { p: [0, 77.6], T: 3, R: s0, L: [-4, 11, 24], ER: 18, EL: 18 }],
  [0.5, { p: [0, 73], T: 3, R: [-stride, 5, 30], L: [stride, 0, -14], SR: arm, SL: -arm, ER: 26, EL: 14 }],
  [0.75, { p: [0, 77.6], T: 3, R: [-4, 11, 24], L: s0, ER: 18, EL: 18 }],
];
const lungeR: Pose = { p: [-2, 43], T: 5, R: [24, 0, 0], L: [-32, 8, 48], SR: -25, SL: 35, ER: 40, EL: 50 };
const lungeL: Pose = { p: [-2, 43], T: 5, R: [-32, 8, 48], L: [24, 0, 0], SR: 35, SL: -25, ER: 50, EL: 40 };
const F = (x: number, h: number, rx: number, rh: number, lx: number, lh: number, arms = 14, bend = 20, T = 0): Pose => ({ p: [x, h], T, R: [rx, rh, rh > 2 ? 30 : 0], L: [lx, lh, lh > 2 ? 30 : 0], SR: arms, SL: arms, ER: bend, EL: bend });

export const CLIPS: Record<string, Clip> = {
  'interval-walking': { view: 'side', ms: 1050, keys: walk(23, 32) },
  'recovery-walking': { view: 'side', ms: 1700, keys: walk(15, 16) },
  'marching-in-place': { view: 'side', ms: 1500, keys: [
    [0, { ...stand, R: [16, 32, 12], SR: -28, SL: 34, ER: 40, EL: 60 }], [0.25, { ...stand, ER: 30, EL: 30 }],
    [0.5, { ...stand, L: [16, 32, 12], SR: 34, SL: -28, ER: 60, EL: 40 }], [0.75, { ...stand, ER: 30, EL: 30 }]] },
  'dynamic-warmup': { view: 'side', ms: 2200, keys: [
    [0, { ...stand, R: [18, 40, 14], SR: 165, SL: 165, ER: 6, EL: 6 }], [0.25, { ...stand, SR: 10, SL: 10 }],
    [0.5, { ...stand, L: [18, 40, 14], SR: 165, SL: 165, ER: 6, EL: 6 }], [0.75, { ...stand, SR: 10, SL: 10 }]] },
  'side-steps': { view: 'front', ms: 2400, keys: [
    [0, F(-22, 74, -30, 0, -14, 0, 16, 40)], [0.12, F(-14, 71, -30, 0, 2, 5, 24, 50)], [0.25, F(-2, 69, -30, 0, 26, 0, 30, 60)], [0.38, F(12, 71, -4, 5, 26, 0, 24, 50)],
    [0.5, F(18, 74, 10, 0, 26, 0, 16, 40)], [0.62, F(10, 71, -6, 5, 26, 0, 24, 50)], [0.75, F(-2, 69, -30, 0, 26, 0, 30, 60)], [0.88, F(-14, 71, -30, 0, 0, 5, 24, 50)]] },
  'calf-raises': { view: 'side', ms: 2600, wall: 46, keys: [[0, { ...stand, SR: 62, SL: 62, ER: 24, EL: 24 }], [0.3, { p: [2, 86.6], R: [0, 9, 38], L: [0, 9, 38], SR: 56, SL: 56, ER: 24, EL: 24 }], [0.42, { p: [2, 86.6], R: [0, 9, 38], L: [0, 9, 38], SR: 56, SL: 56, ER: 24, EL: 24 }]] },
  'bodyweight-squats': { view: 'side', ms: 2800, keys: [[0, { ...stand, SR: 20, SL: 20 }], [0.42, { p: [-19, 42], T: 36, R: s0, L: s0, SR: 86, SL: 86, ER: 4, EL: 4 }], [0.52, { p: [-19, 42], T: 36, R: s0, L: s0, SR: 86, SL: 86, ER: 4, EL: 4 }]] },
  'step-ups': { view: 'side', ms: 3600, box: [-4, 52, 24], keys: [
    [0, { p: [-26, 77.6], R: [-26, 0, 0], L: [-26, 0, 0] }], [0.14, { p: [-24, 75], T: 6, R: [2, 38, 0], L: [-26, 0, 0], SL: 25, SR: -20, ER: 30, EL: 50 }], [0.22, { p: [-18, 74], T: 14, R: [8, 24, 0], L: [-26, 0, 6], SL: 30, SR: -20, ER: 30, EL: 50 }],
    [0.4, { p: [6, 97], T: 6, R: [8, 24, 0], L: [-8, 36, 30], ER: 20, EL: 20 }], [0.5, { p: [8, 100], R: [8, 24, 0], L: [8, 24, 0] }], [0.6, { p: [4, 97], T: 6, R: [8, 24, 0], L: [-12, 36, 20], ER: 20, EL: 20 }],
    [0.78, { p: [-18, 73], T: 12, R: [8, 24, 0], L: [-26, 0, 6], SL: 20, SR: -10, ER: 30, EL: 30 }], [0.88, { p: [-25, 77.6], T: 4, R: [-6, 34, 6], L: [-26, 0, 0] }]] },
  'single-leg-deadlift': { view: 'side', ms: 3600, keys: [[0, stand], [0.2, { p: [-3, 77], T: 36, R: s0, L: [-49, 17, 44], SR: 0, SL: 0, ER: 4, EL: 4 }], [0.45, { p: [-6, 76], T: 78, R: s0, L: [-78, 68, 88], SR: 0, SL: 0, ER: 4, EL: 4 }], [0.55, { p: [-6, 76], T: 78, R: s0, L: [-78, 68, 88], SR: 0, SL: 0, ER: 4, EL: 4 }], [0.8, { p: [-3, 77], T: 36, R: s0, L: [-49, 17, 44], SR: 0, SL: 0, ER: 4, EL: 4 }]] },
  lunges: { view: 'side', ms: 4400, keys: [[0, { p: [-2, 77.6], R: [-2, 0, 0], L: [-2, 0, 0] }], [0.1, { p: [-2, 70], R: [14, 9, -6], L: [-8, 1, 6] }], [0.24, lungeR], [0.3, lungeR], [0.42, { p: [-2, 70], R: [12, 9, 0], L: [-8, 1, 6] }], [0.5, { p: [-2, 77.6], R: [-2, 0, 0], L: [-2, 0, 0] }], [0.6, { p: [-2, 70], L: [14, 9, -6], R: [-8, 1, 6] }], [0.74, lungeL], [0.8, lungeL], [0.92, { p: [-2, 70], L: [12, 9, 0], R: [-8, 1, 6] }]] },
  'pogo-jumps': { view: 'side', ms: 620, keys: [[0, { p: [0, 74], R: [0, 1, 8], L: [0, 1, 8], SR: -12, SL: -12, ER: 50, EL: 50 }], [0.5, { p: [0, 94], R: [0, 20, 42], L: [0, 20, 42], SR: 22, SL: 22, ER: 60, EL: 60 }]] },
  'side-to-side-jumps': { view: 'front', ms: 1500, keys: [[0, F(-22, 62, -28, 0, -16, 0, 26, 60)], [0.12, F(-20, 66, -28, 0, -16, 0, 26, 60)], [0.28, F(0, 88, -6, 16, 6, 16, 44, 50)], [0.44, F(22, 66, 16, 0, 28, 0, 26, 60)], [0.5, F(22, 62, 16, 0, 28, 0, 26, 60)], [0.62, F(20, 66, 16, 0, 28, 0, 26, 60)], [0.78, F(0, 88, -6, 16, 6, 16, 44, 50)], [0.94, F(-22, 66, -28, 0, -16, 0, 26, 60)]] },
  'skater-jumps': { view: 'front', ms: 2200, keys: [[0, F(-30, 58, -34, 0, -50, 20, 30, 50, -8)], [0.1, F(-28, 58, -34, 0, -50, 20, 30, 50, -8)], [0.26, F(0, 80, -26, 14, 24, 16, 60, 20)], [0.44, F(30, 62, 48, 18, 34, 0, 30, 50, 8)], [0.5, F(30, 58, 50, 20, 34, 0, 30, 50, 8)], [0.6, F(28, 58, 50, 20, 34, 0, 30, 50, 8)], [0.76, F(0, 80, -24, 16, 26, 14, 60, 20)], [0.94, F(-30, 62, -34, 0, -48, 18, 30, 50, -8)]] },
  'lunge-jumps': { view: 'side', ms: 2000, keys: [[0, lungeR], [0.1, lungeR], [0.27, { p: [0, 92], T: 2, R: [2, 20, 28], L: [-4, 20, 32], SR: 60, SL: 60, ER: 40, EL: 40 }], [0.45, lungeL], [0.6, lungeL], [0.77, { p: [0, 92], T: 2, R: [-4, 20, 32], L: [2, 20, 28], SR: 60, SL: 60, ER: 40, EL: 40 }], [0.95, lungeR]] },
  'box-jumps': { view: 'side', ms: 4200, box: [2, 54, 24], keys: [
    [0, { p: [-32, 77.6], R: [-32, 0, 0], L: [-32, 0, 0] }], [0.13, { p: [-46, 48], T: 44, R: [-32, 0, 0], L: [-32, 0, 0], SR: -50, SL: -50 }], [0.22, { p: [-14, 96], T: 12, R: [-14, 34, 26], L: [-14, 34, 26], SR: 130, SL: 130 }], [0.32, { p: [10, 66], T: 36, R: [24, 24, 0], L: [24, 24, 0], SR: 70, SL: 70 }], [0.38, { p: [10, 66], T: 36, R: [24, 24, 0], L: [24, 24, 0], SR: 70, SL: 70 }],
    [0.5, { p: [24, 100], R: [24, 24, 0], L: [24, 24, 0] }], [0.6, { p: [18, 98], T: 4, R: [4, 34, 10], L: [24, 24, 0] }], [0.72, { p: [-8, 74], T: 10, R: [-28, 0, 0], L: [18, 24, 0] }], [0.84, { p: [-27, 77.6], T: 4, R: [-32, 0, 0], L: [-14, 32, 10] }], [0.92, { p: [-32, 77.6], R: [-32, 0, 0], L: [-32, 0, 0] }]] },
  'ankle-mobility': { view: 'side', ms: 2400, wall: 46, keys: [[0, { p: [0, 77.6], R: [18, 14, -26], L: s0, SR: 80, SL: 80, ER: 6, EL: 6 }], [0.5, { p: [0, 77.6], R: [18, 14, 42], L: s0, SR: 80, SL: 80, ER: 6, EL: 6 }]] },
  'hip-mobility': { view: 'side', ms: 2600, wall: 47, keys: [[0, { p: [0, 77], T: -2, R: [25, 9, -6], L: s0, SR: 82, SL: 82, ER: 4, EL: 4 }], [0.5, { p: [0, 77], T: 5, R: [-32, 14, 34], L: s0, SR: 78, SL: 78, ER: 6, EL: 6 }]] },
};

const rad = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: Pose, b: Pose, t: number): Required<Pose> => {
  const n = (x: number | undefined, y: number | undefined, d: number) => lerp(x ?? d, y ?? d, t);
  const f = (x: Foot, y: Foot): Foot => [lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)];
  return { p: [lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t)], R: f(a.R, b.R), L: f(a.L, b.L), T: n(a.T, b.T, 0), SR: n(a.SR, b.SR, 4), ER: n(a.ER, b.ER, 10), SL: n(a.SL, b.SL, 4), EL: n(a.EL, b.EL, 10) };
};
function poseAt(c: Clip, t: number): Required<Pose> {
  const k = c.keys; let i = k.length - 1;
  while (i > 0 && (k[i] as (typeof k)[number])[0] > t) i--;
  const a = k[i] as (typeof k)[number], b = (k[i + 1] ?? k[0]) as (typeof k)[number];
  const end = i + 1 < k.length ? b[0] : 1;
  const u = end === a[0] ? 0 : (t - a[0]) / (end - a[0]);
  return mix(a[1], b[1], (1 - Math.cos(Math.PI * u)) / 2);
}
/** Knee position; bends toward +x. */
function knee(hip: Pt, ankle: Pt): { k: Pt; a: Pt } {
  let dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.hypot(dx, dy) || 1;
  const max = THIGH + SHIN - 0.3;
  if (d > max) { ankle = [hip[0] + (dx / d) * max, hip[1] + (dy / d) * max]; dx = ankle[0] - hip[0]; dy = ankle[1] - hip[1]; d = max; }
  const along = (THIGH ** 2 - SHIN ** 2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, THIGH ** 2 - along ** 2));
  return { k: [hip[0] + (dx / d) * along + (dy / d) * off, hip[1] + (dy / d) * along - (dx / d) * off], a: ankle };
}
export function draw(id: string, t: number): Drawing {
  const c = CLIPS[id] ?? (CLIPS['recovery-walking'] as Clip);
  const o = poseAt(c, ((t % 1) + 1) % 1), front = c.view === 'front';
  const pelvis: Pt = [CX + o.p[0], FLOOR - o.p[1]];
  const neck: Pt = [pelvis[0] + TORSO * Math.sin(o.T * rad), pelvis[1] - TORSO * Math.cos(o.T * rad)];
  const head: Pt = [neck[0] + 14 * Math.sin(o.T * 0.7 * rad), neck[1] - 14 * Math.cos(o.T * 0.7 * rad)];
  const leg = (f: Foot, side: -1 | 1) => {
    const hip: Pt = front ? [pelvis[0] + side * 6, pelvis[1]] : pelvis;
    let a: Pt = [CX + f[0], FLOOR - ANKLE - f[1]], k: Pt;
    if (front) { const slack = Math.max(0, THIGH + SHIN - Math.hypot(a[0] - hip[0], a[1] - hip[1])); k = [(hip[0] + a[0]) / 2 + side * (1 + slack * 0.28), (hip[1] + a[1]) / 2]; }
    else ({ k, a } = knee(hip, a));
    const cs = Math.cos(f[2] * rad), sn = Math.sin(f[2] * rad);
    const rot = (x: number, y: number): Pt => [a[0] + x * cs - y * sn, a[1] + x * sn + y * cs];
    return { leg: [hip, k, a], foot: front ? [[a[0] - side, a[1] + 3], [a[0] + side * 7, a[1] + 3 + (f[2] > 5 ? 3 : 0)]] as Pt[] : [rot(-4, 3), rot(13, 3)] };
  };
  const arm = (S: number, E: number, side: -1 | 1): Pt[] => {
    const sh: Pt = [neck[0] + (front ? side * 9 : 0), neck[1] + 5], dir = front ? side : 1;
    const e: Pt = [sh[0] + dir * UP * Math.sin(S * rad), sh[1] + UP * Math.cos(S * rad)];
    const b = front ? S - E : S + E;
    return [sh, e, [e[0] + dir * FORE * Math.sin(b * rad), e[1] + FORE * Math.cos(b * rad)]];
  };
  const R = leg(o.R, -1), L = leg(o.L, 1);
  return {
    head, neck, pelvis, near: { ...R, arm: arm(o.SR, o.ER, -1) }, far: { ...L, arm: arm(o.SL, o.EL, 1) },
    ...(c.box ? { box: { x: CX + c.box[0], y: FLOOR - c.box[2], w: c.box[1], h: c.box[2] } } : {}), ...(c.wall ? { wall: CX + c.wall } : {}),
    shadow: { x: pelvis[0], w: Math.max(12, 34 - Math.max(0, o.p[1] - STAND) * 0.6) },
  };
}
export const isFront = (id: string) => CLIPS[id]?.view === 'front';
export const duration = (id: string) => CLIPS[id]?.ms ?? 1600;
/** A representative frame for still thumbnails and reduced motion. */
export const POSTER: Record<string, number> = { 'interval-walking': 0, 'recovery-walking': 0, 'marching-in-place': 0, 'dynamic-warmup': 0, 'side-steps': 0.25, 'calf-raises': 0.36, 'bodyweight-squats': 0.47, 'step-ups': 0.24, 'single-leg-deadlift': 0.5, lunges: 0.27, 'pogo-jumps': 0.5, 'side-to-side-jumps': 0.28, 'skater-jumps': 0.5, 'lunge-jumps': 0.27, 'box-jumps': 0.22, 'ankle-mobility': 0.1, 'hip-mobility': 0.02 };
