import { expect, test } from '@playwright/test';
import { onboard, to } from './helpers';
test('works with the network off after the first visit', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit on desktop cannot intercept service workers while offline');
  await onboard(page, { clock: false }); await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined)); await page.waitForFunction(async () => (await caches.keys()).length > 0 && (await (await caches.open((await caches.keys())[0]!)).keys()).length > 15);
  await page.reload(); await context.setOffline(true); await page.reload(); await expect(page.getByRole('heading', { name: 'أهلًا تجربة' })).toBeVisible();
  for (const r of ['stats', 'library/lunges', 'track', 'race']) { await to(page, r); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); }
  await page.getByRole('navigation').getByRole('button', { name: 'المسجّل' }).click(); await page.getByRole('button', { name: 'أضف نشاطًا يدويًا' }).click(); await page.getByLabel('المسافة').fill('1'); await page.getByLabel('المدة').fill('12'); await page.getByRole('button', { name: 'احفظ النشاط' }).click(); await expect(page.getByText('1.00 كم مشي')).toBeVisible();
});
