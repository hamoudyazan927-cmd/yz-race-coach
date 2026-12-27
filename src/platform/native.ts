import { Capacitor } from '@capacitor/core';
export const isNative = Capacitor.isNativePlatform();

export async function buzz(on: boolean, strong = false) {
  if (!on) return;
  try {
    if (isNative) { const { Haptics, ImpactStyle } = await import('@capacitor/haptics'); await Haptics.impact({ style: strong ? ImpactStyle.Heavy : ImpactStyle.Light }); }
    else navigator.vibrate?.(strong ? [120, 60, 120] : 30);
  } catch { /* haptics are optional */ }
}
let lock: WakeLockSentinel | null = null;
/** Keep the screen on during a workout. Returns false when the platform cannot. */
export async function keepAwake(on: boolean): Promise<boolean> {
  try {
    if (isNative) { const { KeepAwake } = await import('@capacitor-community/keep-awake'); await (on ? KeepAwake.keepAwake() : KeepAwake.allowSleep()); return true; }
    if (!('wakeLock' in navigator)) return false;
    if (on) lock = await navigator.wakeLock.request('screen'); else { await lock?.release(); lock = null; }
    return true;
  } catch { return false; }
}
export async function syncStatusBar(dark: boolean) {
  if (!isNative) return;
  try { const { StatusBar, Style } = await import('@capacitor/status-bar'); await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }); } catch { /* cosmetic */ }
}
export async function saveFile(name: string, text: string): Promise<void> {
  if (isNative) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ files: [uri] });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
