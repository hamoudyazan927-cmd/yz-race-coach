import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { checkIn, elapse, onboard, startToday, to } from './helpers';

const errors = new WeakMap<object, string[]>();
test.beforeEach(({ page }) => { const e: string[] = []; errors.set(page, e); page.on('pageerror', (x) => e.push(x.message)); page.on('console', (m) => { if (m.type() === 'error') e.push(m.text()); }); });
test.afterEach(({ page }) => { expect(errors.get(page)).toEqual([]); });

test('onboarding validates, accepts Arabic digits and survives reload', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('button', { name: 'التالي' }).click(); await expect(page.getByText('اختر إجابة حتى نكمل.')).toBeVisible();
  await page.getByRole('button', { name: 'لا', exact: true }).click(); await page.getByRole('button', { name: 'التالي' }).click();
  await page.getByLabel('الوزن').fill('9'); await expect(page.getByText('اكتب رقمًا بين 25 و 350.')).toBeVisible();
  await page.getByLabel('الوزن').fill('٩٠٫٥'); await page.getByLabel('الاسم').fill('تجربة'); await page.getByRole('button', { name: 'أقل من 10 دقائق' }).click(); await page.getByRole('button', { name: 'التالي' }).click(); await page.getByRole('button', { name: 'ابدأ الخطة' }).click();
  await expect(page.getByRole('heading', { name: 'أهلًا تجربة' })).toBeVisible(); await page.reload(); await expect(page.getByRole('heading', { name: 'أهلًا تجربة' })).toBeVisible();
  await to(page, 'settings'); await expect(page.getByLabel('الوزن')).toHaveValue('90.5');
});

test('every tab and exercise opens', async ({ page }) => {
  await onboard(page);
  for (const [tab, h] of [['الخطة', 'خطة الخمسة أيام'], ['المسجّل', 'مسجّل المشي والجري'], ['التحليل', 'التحليل'], ['السباق', 'يوم السباق']] as const) { await page.getByRole('navigation').getByRole('button', { name: tab }).click(); await expect(page.getByRole('heading', { level: 1, name: h })).toBeVisible(); }
  await to(page, 'library'); const cards = page.locator('main section button'); await expect(cards).toHaveCount(17);
  for (let i = 0; i < 17; i++) { await cards.nth(i).click(); await expect(page.getByRole('heading', { name: 'طريقة التنفيذ' })).toBeVisible(); await expect(page.getByRole('img', { name: /رسم متحرك/ })).toBeVisible(); await page.getByRole('button', { name: 'رجوع' }).click(); await expect(cards).toHaveCount(17); }
  await to(page, 'library/box-jumps'); await expect(page.getByText('للتثقيف فقط قبل السباق')).toBeVisible(); await expect(page.getByRole('button', { name: /جرّبه/ })).toHaveCount(0);
});

test('timer counts, pauses, resumes, skips and completes a whole session', async ({ page }) => {
  await onboard(page, { capacity: 'أقل من 10 دقائق' }); await startToday(page);
  await expect(page.getByText('الخطوة 1 من')).toBeVisible();
  const clock = page.locator('main .text-6xl'); await elapse(page, 10_000); await expect(clock).toHaveText(/^1:(50|4\d)$/);
  await page.getByRole('button', { name: 'إيقاف مؤقت' }).click(); const held = await clock.innerText(); await elapse(page, 30_000); await expect(clock).toHaveText(held);
  await page.getByRole('button', { name: 'استئناف' }).click(); await elapse(page, 110_500); await expect(page.getByRole('heading', { name: 'مرونة الكاحل' })).toBeVisible();
  await page.getByRole('button', { name: 'تخطّي' }).click(); await expect(page.getByRole('heading', { name: 'إحماء حركي' })).toBeVisible();
  for (const ms of [90_500, 120_000, 60_000, 180_000, 60_500]) await elapse(page, ms);
  await expect(page.getByRole('heading', { name: 'خلّصت الجلسة' })).toBeVisible();
  await page.getByRole('button', { name: 'كيف كانت الجلسة كاملة؟: 4', exact: true }).click(); await page.getByRole('button', { name: 'الرئيسية' }).first().click();
  await expect(page.getByText('خلّصت تدريب اليوم')).toBeVisible(); await expect(page.getByText('20%')).toBeVisible();
});

test('a reload in the middle keeps the session and does not count closed time', async ({ page }) => {
  await onboard(page); await startToday(page); await elapse(page, 20_000); await page.reload();
  await page.getByRole('button', { name: 'استئناف' }).waitFor(); await elapse(page, 60_000);
  await expect(page.getByRole('heading', { name: 'مشي في المكان' })).toBeVisible(); await expect(page.locator('main .text-6xl')).toHaveText(/^1:(3[5-9]|4\d)$/);
});

test('hard effort shortens the session, exhaustion goes to cool-down', async ({ page }) => {
  await onboard(page, { capacity: 'أكثر من 40 دقيقة' }); await startToday(page);
  const total = async () => Number((await page.getByText(/الخطوة/).innerText()).match(/من (\d+)/)![1]); const before = await total();
  const log = async (rpe: number, talk: string) => { await page.getByRole('button', { name: /سجّل التعب|كيف مجهودك/ }).click(); await page.getByRole('button', { name: `التعب (RPE): ${rpe}`, exact: true }).click(); await page.getByRole('button', { name: talk }).click(); await page.getByRole('button', { name: 'سجّل المجهود' }).click(); };
  await log(7, 'جمل قصيرة'); await expect(page.getByText(/خففنا ما تبقى/)).toBeVisible(); expect(await total()).toBeLessThan(before);
  await elapse(page, 1000); await log(9, 'ما أقدر'); await expect(page.getByRole('heading', { name: 'مشي تهدئة' })).toBeVisible();
  await elapse(page, 180_500); await elapse(page, 60_500); await expect(page.getByRole('heading', { name: 'قرار سليم' })).toBeVisible();
  await page.getByRole('button', { name: 'الرئيسية' }).first().click(); await expect(page.getByText('اليوم استشفاء فقط')).toBeVisible();
});

test('symptoms stop everything and block training', async ({ page }) => {
  await onboard(page); await startToday(page); await elapse(page, 5000);
  await page.getByRole('button', { name: 'مو بخير' }).click(); await page.getByRole('button', { name: 'عندي واحد من هذي الأعراض' }).click();
  await expect(page.getByRole('link', { name: /997/ })).toHaveAttribute('href', 'tel:997');
  await page.getByRole('button', { name: 'الرئيسية' }).first().click(); await expect(page.getByText('لا تدريب اليوم')).toBeVisible(); await expect(page.getByRole('button', { name: /ابدأ/ })).toHaveCount(0);
  await to(page, 'track'); await expect(page.getByRole('button', { name: 'ابدأ التسجيل' })).toBeDisabled(); await to(page, 'workout/today'); await expect(page.getByRole('heading', { name: 'لا تدريب اليوم' })).toBeVisible();
});

test('check-in with high fatigue turns the day into recovery', async ({ page }) => {
  await onboard(page); await to(page, 'checkin'); await page.getByRole('button', { name: 'احفظ', exact: true }).click(); await expect(page.getByText(/أكمل التعب/)).toBeVisible();
  await checkIn(page, 9, 2); await expect(page.getByText('اليوم استشفاء فقط')).toBeVisible(); await expect(page.getByText('7 دقيقة')).toBeVisible();
});

test('GPS tracker measures distance and pace', async ({ page, context, browserName }) => {
  await context.grantPermissions(['geolocation']); await context.setGeolocation({ latitude: 24.7, longitude: 46.7, accuracy: 5 });
  await onboard(page, { clock: false }); await to(page, 'track'); await page.getByRole('button', { name: 'ابدأ التسجيل' }).click(); await expect(page.getByText(/دقة الموقع/)).toBeVisible({ timeout: 15_000 });
  for (let i = 1; i <= 8; i++) { await page.waitForTimeout(1900); await context.setGeolocation({ latitude: 24.7 + (i * 9) / 111_195, longitude: 46.7, accuracy: 5 }); }
  await page.waitForTimeout(800); await page.getByRole('button', { name: 'إنهاء' }).click();
  const km = Number(await page.locator('dl dd').first().innerText()); expect(km, browserName).toBeGreaterThanOrEqual(0.05); expect(km).toBeLessThanOrEqual(0.08);
  await page.getByRole('button', { name: 'احفظ النشاط' }).click(); await expect(page.getByRole('listitem').filter({ hasText: 'كم' }).first()).toBeVisible();
});

test('denied location still times the walk and accepts a typed distance', async ({ page, context }) => {
  await context.clearPermissions(); await page.addInitScript(() => { navigator.geolocation.watchPosition = (_o, e) => { setTimeout(() => e?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError), 10); return 1; }; });
  await onboard(page); await to(page, 'track'); await page.getByRole('button', { name: 'ابدأ التسجيل' }).click(); await elapse(page, 1000); await expect(page.getByText(/إذن الموقع مرفوض/)).toBeVisible();
  await elapse(page, 599_000); await page.getByRole('button', { name: 'إنهاء' }).click(); await page.getByLabel('المسافة').fill('30'); await expect(page.getByText(/غير منطقية/)).toBeVisible(); await page.getByLabel('المسافة').fill('0.8');
  await expect(page.getByText('12:30')).toBeVisible(); await page.getByRole('button', { name: 'احفظ النشاط' }).click(); await expect(page.getByText('0.80 كم مشي')).toBeVisible();
});

test('manual activity feeds analytics and the cut-off check; delete works', async ({ page }) => {
  await onboard(page); await to(page, 'track'); await page.getByRole('button', { name: 'أضف نشاطًا يدويًا' }).click(); await page.getByLabel('المسافة').fill('2'); await page.getByLabel('المدة').fill('25'); await page.getByRole('button', { name: 'احفظ النشاط' }).click(); await expect(page.getByText('2.00 كم مشي')).toBeVisible();
  await to(page, 'stats'); await expect(page.getByText('دقائق النشاط').first().locator('..')).toContainText('25'); await expect(page.locator('.recharts-surface').first()).toBeVisible(); await expect(page.locator('.recharts-responsive-container').first()).toContainText('27/12');
  await to(page, 'race'); await page.getByLabel('الحد').fill('100'); await page.getByRole('button', { name: 'احفظ' }).click(); await expect(page.getByText('10:00')).toBeVisible(); await expect(page.getByText(/أبطأ من المطلوب/)).toBeVisible();
  await page.getByRole('checkbox', { name: /حذاء مجرّب/ }).click(); await expect(page.getByRole('checkbox', { name: /حذاء مجرّب/ })).toHaveAttribute('aria-checked', 'true'); await page.reload(); await expect(page.getByRole('checkbox', { name: /حذاء مجرّب/ })).toHaveAttribute('aria-checked', 'true');
  await to(page, 'track'); await page.getByRole('button', { name: 'حذف' }).click(); await page.getByRole('button', { name: 'احذف السجل' }).click(); await expect(page.getByText('2.00 كم مشي')).toHaveCount(0);
});

test('backup export, wipe and restore', async ({ page }) => {
  await onboard(page); await to(page, 'settings');
  const dl = page.waitForEvent('download'); await page.getByRole('button', { name: 'صدّر نسخة احتياطية' }).click(); const path = (await (await dl).path())!; expect(JSON.parse(readFileSync(path, 'utf8')).profile.name).toBe('تجربة');
  await page.getByLabel('ملف النسخة الاحتياطية').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other"}') }); await expect(page.getByText(/ليس نسخة احتياطية/)).toBeVisible();
  await page.getByRole('button', { name: 'احذف كل بياناتي' }).click(); await page.getByRole('button', { name: 'احذف الكل' }).click(); await expect(page.getByText('نجهزك لسباقك بأمان')).toBeVisible();
  await page.reload(); await expect(page.getByText('نجهزك لسباقك بأمان')).toBeVisible();
  await page.getByRole('button', { name: 'لا', exact: true }).click(); await page.getByRole('button', { name: 'التالي' }).click(); await page.getByRole('button', { name: 'أقل من 10 دقائق' }).click(); await page.getByRole('button', { name: 'التالي' }).click(); await page.getByRole('button', { name: 'ابدأ الخطة' }).click(); await expect(page.getByRole('heading', { name: 'أهلًا بك' })).toBeVisible();
  await to(page, 'settings'); await page.getByLabel('ملف النسخة الاحتياطية').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: readFileSync(path) }); await page.getByRole('button', { name: 'استبدل' }).click(); await expect(page.getByRole('heading', { name: 'أهلًا تجربة' })).toBeVisible();
});

test('dark mode is remembered', async ({ page }) => { await onboard(page); await to(page, 'settings'); await page.getByRole('button', { name: 'داكن' }).click(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); });

test('race day replaces training', async ({ page }) => { await onboard(page); await page.clock.setSystemTime(new Date('2027-01-01T05:00:00+03:00')); await page.reload(); await expect(page.getByText('اليوم سباقك')).toBeVisible(); await expect(page.getByText(/^(01:00:00|00:59:5\d)$/)).toBeVisible(); await to(page, 'workout/race-warmup'); await expect(page.getByText('إحماء السباق')).toBeVisible(); });

for (const [name, width, height] of [['SE', 320, 568], ['SE3', 375, 667], ['15', 393, 852], ['Pro Max', 440, 956]] as const) test(`no overflow on iPhone ${name}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await onboard(page);
  for (const r of ['', 'plan', 'plan/3', 'track', 'stats', 'race', 'library', 'library/single-leg-deadlift', 'checkin', 'settings']) { await to(page, r); await page.waitForTimeout(120); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), r).toBeLessThanOrEqual(0); }
  await to(page, ''); await startToday(page); await elapse(page, 1000); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const small = await page.locator('main button:visible').evaluateAll((b) => b.filter((x) => x.getBoundingClientRect().height < 44).length); expect(small).toBe(0);
});
