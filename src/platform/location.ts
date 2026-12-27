import { registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';
import type { Fix } from '../domain/gps';
import { isNative } from './native';

const Bg = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');
export type LocationError = 'denied' | 'unavailable' | 'unsupported';

/** Native app: keeps recording with the screen locked. Web/PWA: iOS pauses location when the page is hidden. */
export function watchLocation(onFix: (f: Fix) => void, onError: (e: LocationError) => void): () => void {
  if (isNative) {
    let id: string | null = null, stopped = false;
    Bg.addWatcher({ requestPermissions: true, stale: false, distanceFilter: 3, backgroundTitle: 'YZ Race Coach', backgroundMessage: 'تسجيل المسافة' }, (p, err) => {
      if (stopped) return;
      if (err) { onError(err.code === 'NOT_AUTHORIZED' ? 'denied' : 'unavailable'); return; }
      if (p) onFix({ lat: p.latitude, lon: p.longitude, accuracy: p.accuracy, time: p.time ?? Date.now() });
    }).then((x) => { id = x; if (stopped) void Bg.removeWatcher({ id: x }); }, () => onError('unavailable'));
    return () => { stopped = true; if (id) void Bg.removeWatcher({ id }); };
  }
  if (!('geolocation' in navigator)) { onError('unsupported'); return () => {}; }
  const w = navigator.geolocation.watchPosition(
    // Live fixes only, so arrival time is right; browsers disagree on the epoch of p.timestamp.
    (p) => onFix({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy, time: Date.now() }),
    (e) => onError(e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable'),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 30_000 });
  return () => navigator.geolocation.clearWatch(w);
}
export const openLocationSettings = () => { if (isNative) void Bg.openSettings(); };
