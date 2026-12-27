// Original icon: a running track seen from above. Rendered once with Playwright; outputs are committed.
import { chromium } from '@playwright/test';
const lane = (o, c) => `<rect x="${150 + o}" y="${262 + o}" width="${724 - 2 * o}" height="${500 - 2 * o}" rx="${250 - o}" fill="none" stroke="${c}" stroke-width="46"/>`;
const mark = `<g transform="rotate(-24 512 512)">${lane(0, '#fff')}${lane(72, 'rgba(255,255,255,.55)')}${lane(144, '#fff')}<rect x="494" y="216" width="36" height="236" fill="#16202b"/></g>`;
const svg = (bg, scale = 1, size = 1024) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}" style="display:block"><rect width="1024" height="1024" fill="${bg}"/><g transform="translate(${512 * (1 - scale)} ${512 * (1 - scale)}) scale(${scale})">${mark}</g></svg>`;
const b = await chromium.launch();
for (const [path, size, scale] of [['public/icon-192.png', 192, 0.86], ['public/icon-512.png', 512, 0.86], ['public/apple-touch-icon.png', 180, 0.92], ['assets/ios/AppIcon-1024.png', 1024, 0.92], ['assets/ios/splash-2732.png', 2732, 0.22]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<body style="margin:0">${svg('#c2371d', scale, size)}</body>`);
  await p.screenshot({ path }); await p.close();
}
await b.close();
