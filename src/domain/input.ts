/** Reads a number typed with Western or Arabic digits. Null when empty, NaN when invalid. */
export function parseNum(text: string): number | null {
  const t = text.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/[٫,،]/g, '.');
  if (!t) return null;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}
export const inRange = (n: number | null, lo: number, hi: number): n is number => n !== null && n >= lo && n <= hi;
