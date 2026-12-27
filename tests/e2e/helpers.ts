import { expect, type Page } from '@playwright/test';
export const START = new Date('2026-12-27T09:00:00+03:00');
export async function onboard(p: Page, o: { capacity?: string; clock?: boolean } = {}) {
  if (o.clock !== false) await p.clock.install({ time: START });
  await p.goto('/');
  await p.getByRole('button', { name: 'لا', exact: true }).click(); await p.getByRole('button', { name: 'التالي' }).click();
  await p.getByLabel('الاسم').fill('تجربة'); await p.getByLabel('الطول').fill('١٧٠'); await p.getByLabel('الوزن').fill('80');
  await p.getByRole('button', { name: o.capacity ?? 'من 10 إلى 20 دقيقة' }).click(); await p.getByRole('button', { name: 'التالي' }).click();
  await p.getByRole('button', { name: 'ابدأ الخطة' }).click(); await expect(p.getByRole('heading', { name: 'أهلًا تجربة' })).toBeVisible();
}
export async function checkIn(p: Page, fatigue = 2, soreness = 1, sleep = 'جيد') {
  await p.getByRole('button', { name: `التعب العام: ${fatigue}`, exact: true }).click(); await p.getByRole('button', { name: `ألم العضلات: ${soreness}`, exact: true }).click(); await p.getByRole('button', { name: sleep, exact: true }).click();
  await p.getByRole('button', { name: 'احفظ', exact: true }).click();
}
export const to = (p: Page, h: string) => p.evaluate((x) => { location.hash = '#/' + x; }, h);
export async function startToday(p: Page) { await p.getByRole('button', { name: 'سجّل حالتك وابدأ' }).click(); await checkIn(p); await p.getByRole('button', { name: 'ابدأ الآن' }).click(); }
/** Jump to just before the target, then run the last 1.5 s tick by tick. Stays inside one timer step, so nothing is skipped. */
export async function elapse(p: Page, ms: number) { if (ms > 3000) await p.clock.fastForward(ms - 1500); await p.clock.runFor(Math.min(ms, 1500)); }
