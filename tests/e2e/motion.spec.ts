import { expect, test } from '@playwright/test';
import { onboard, to } from './helpers';
test.use({ contextOptions: { reducedMotion: 'no-preference' } });
test('exercise figures animate, and step titles change with motion on', async ({ page }) => {
  await onboard(page, { clock: false }); await to(page, 'library/bodyweight-squats');
  const line = page.getByRole('img', { name: /رسم متحرك/ }).locator('polyline').nth(4); const a = await line.getAttribute('points'); await page.waitForTimeout(500); expect(await line.getAttribute('points')).not.toBe(a);
  await to(page, 'workout/race-warmup'); await page.getByRole('button', { name: 'ابدأ الآن' }).click(); await page.getByRole('button', { name: 'تخطّي' }).click(); await expect(page.getByRole('heading', { name: 'مرونة الكاحل' })).toBeVisible(); await expect(page.getByRole('heading', { name: 'مشي في المكان' })).toHaveCount(0);
});
test('reduced motion shows a still frame', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ reducedMotion: 'reduce', baseURL }), page = await c.newPage(); await onboard(page, { clock: false }); await to(page, 'library/bodyweight-squats');
  const line = page.getByRole('img', { name: /رسم متحرك/ }).locator('polyline').nth(4); const a = await line.getAttribute('points'); await page.waitForTimeout(400); expect(await line.getAttribute('points')).toBe(a); await c.close();
});
