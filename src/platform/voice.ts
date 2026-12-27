const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
export const voiceSupported = !!synth;
/** null until the browser has reported its voices. */
export function hasArabicVoice(): boolean | null {
  const v = synth?.getVoices() ?? [];
  return v.length ? v.some((x) => x.lang.toLowerCase().startsWith('ar')) : null;
}
export function speak(text: string, on: boolean) {
  if (!on || !synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ar-SA'; u.rate = 0.95;
  const v = synth.getVoices().find((x) => x.lang.toLowerCase().startsWith('ar'));
  if (v) u.voice = v;
  synth.speak(u);
}
export const hush = () => synth?.cancel();
