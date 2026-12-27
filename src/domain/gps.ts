import type { MoveMode } from './types';

export interface Fix { lat: number; lon: number; accuracy: number; time: number }
export interface TrackState {
  last: Fix | null;
  distanceM: number;
  walkM: number; runM: number; walkSec: number; runSec: number;
  accepted: number;
  /** Fixes thrown away because they were inaccurate or physically implausible. */
  rejected: number;
  /** Time without a usable signal that was not turned into distance. */
  gapSec: number;
}
export const emptyTrack = (): TrackState => ({ last: null, distanceM: 0, walkM: 0, runM: 0, walkSec: 0, runSec: 0, accepted: 0, rejected: 0, gapSec: 0 });

export const MAX_ACCURACY_M = 30;
export const MAX_SPEED_MS = 7;
/** 7.2 km/h: around here most people switch from walking to jogging. */
export const RUN_SPEED_MS = 2;
export const MAX_GAP_SEC = 60;

export function haversineM(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6_371_008.8, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Pure reducer for GPS fixes. `last` only moves when real movement is accepted, so standing
 * still does not slowly add phantom metres.
 */
export function addFix(s: TrackState, f: Fix): TrackState {
  if (![f.lat, f.lon, f.accuracy, f.time].every(Number.isFinite) || f.accuracy > MAX_ACCURACY_M) return { ...s, rejected: s.rejected + 1 };
  if (!s.last) return { ...s, last: f, accepted: s.accepted + 1 };
  const dt = (f.time - s.last.time) / 1000;
  if (dt <= 0) return { ...s, rejected: s.rejected + 1 };
  const d = haversineM(s.last, f);
  const noise = Math.max(4, Math.min(12, (s.last.accuracy + f.accuracy) / 4));
  if (d < noise) {
    // Not moving (or not enough yet). After a while re-anchor so a pause is not averaged into walking speed.
    return dt > 20 ? { ...s, last: f } : s;
  }
  if (dt > MAX_GAP_SEC) return { ...s, last: f, gapSec: s.gapSec + dt, accepted: s.accepted + 1 };
  const v = d / dt;
  if (v > MAX_SPEED_MS) return { ...s, rejected: s.rejected + 1 };
  const mode: MoveMode = v >= RUN_SPEED_MS ? 'run' : 'walk';
  return {
    ...s, last: f, accepted: s.accepted + 1, distanceM: s.distanceM + d,
    walkM: s.walkM + (mode === 'walk' ? d : 0), runM: s.runM + (mode === 'run' ? d : 0),
    walkSec: s.walkSec + (mode === 'walk' ? dt : 0), runSec: s.runSec + (mode === 'run' ? dt : 0),
  };
}
/** Drop the anchor on pause so ground covered while paused is never counted. */
export const breakTrack = (s: TrackState): TrackState => ({ ...s, last: null });
