// Dev helper: node scripts/shots.mjs <outDir> [light|dark] — screenshots of every screen with sample data typed for the test only.
import { webkit } from '@playwright/test';
const [out, scheme = 'light'] = process.argv.slice(2);
const b = await webkit.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, locale: 'ar-SA', timezoneId: 'Asia/Riyadh', isMobile: true, hasTouch: true, serviceWorkers: 'block' });
const p = await c.newPage(); p.setDefaultTimeout(6000); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const shot = async (n, full = true) => { await p.waitForTimeout(n === 'home' || n === 'stats' ? 1800 : 450); await p.screenshot({ path: `${out}/${scheme}-${n}.png`, fullPage: full }); };
const at = (h) => p.evaluate((x) => { location.hash = '#/' + x; }, h);
await p.goto('http://127.0.0.1:4175/'); await shot('on1');
await p.getByRole('button', { name: 'لا', exact: true }).click(); await p.getByRole('button', { name: 'التالي' }).click();
await p.getByLabel('الاسم').fill('تجربة'); await p.getByLabel('الطول').fill('١٧٠'); await p.getByLabel('الوزن').fill('80'); await p.getByRole('button', { name: 'من 10 إلى 20 دقيقة' }).click(); await shot('on2');
await p.getByRole('button', { name: 'التالي' }).click(); await shot('on3'); await p.getByRole('button', { name: 'ابدأ الخطة' }).click(); await shot('home0');
await at('checkin'); await p.getByRole('button', { name: 'التعب العام: 6' }).click(); await p.getByRole('button', { name: 'ألم العضلات: 2' }).click(); await p.getByRole('button', { name: 'جيد' }).click(); await shot('checkin'); await p.getByRole('button', { name: 'احفظ' }).click(); await p.getByText('أهلًا').waitFor();
await at('track'); for (const [d, m] of [['1.5', '20'], ['2', '25']]) { await p.getByRole('button', { name: 'أضف نشاطًا يدويًا' }).click(); await p.getByLabel('المسافة').fill(d); await p.getByLabel('المدة').fill(m); await p.waitForTimeout(400); if (d === '2') await shot('manual', false); await p.getByRole('button', { name: 'احفظ النشاط' }).click(); await p.waitForTimeout(500); }
await shot('track'); await at(''); await shot('home'); await at('plan'); await shot('plan'); await at('plan/1'); await shot('day'); await at('library'); await shot('library'); await at('library/box-jumps'); await shot('exercise'); await at('stats'); await shot('stats'); await at('race'); await p.getByLabel('الحد').fill('150'); await p.getByRole('button', { name: 'احفظ' }).click(); await shot('race'); await at('settings'); await shot('settings');
await at('workout/today'); await shot('ready'); await p.getByRole('button', { name: 'ابدأ الآن' }).click(); await shot('live', false); await p.getByRole('button', { name: 'سجّل التعب' }).click(); await shot('effort', false); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.getByRole('button', { name: 'مو بخير' }).click(); await shot('sos', false);
console.log('errors:', errs); await b.close();
