// Dev helper: draws 6 frames of every exercise animation into one PNG for visual review.
import { chromium } from '@playwright/test';
import { CLIPS, draw, FLOOR, isFront } from '../src/ui/rig.ts';
const pl = (p, w, c) => `<polyline points="${p.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const cell = (id, t) => { const d = draw(id, t), F = isFront(id) ? '#b93a20' : '#d99'; return `<svg viewBox="0 0 200 200" width="150" height="150" style="border:1px solid #ddd"><path d="M10 ${FLOOR}H190" stroke="#888"/>${d.wall ? `<path d="M${d.wall} 30V${FLOOR}" stroke="#888" stroke-width="4"/>` : ''}${d.box ? `<rect x="${d.box.x}" y="${d.box.y}" width="${d.box.w}" height="${d.box.h}" fill="#ccc"/>` : ''}${pl(d.far.arm, 7, F)}${pl(d.far.leg, 10, F)}${pl(d.far.foot, 7, F)}${pl([d.pelvis, d.neck], 17, '#333')}${pl(d.near.leg, 10, '#b93a20')}${pl(d.near.foot, 7, '#b93a20')}${pl(d.near.arm, 7, '#b93a20')}<circle cx="${d.head[0]}" cy="${d.head[1]}" r="10" fill="#333"/></svg>`; };
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1960, height: 1500 } });
await p.setContent(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font:11px Arial">${Object.keys(CLIPS).map((id) => `<div>${id}<br>${[0, 1, 2, 3, 4, 5].map((i) => cell(id, i / 6)).join('')}</div>`).join('')}</div>`);
await p.screenshot({ path: process.argv[2] }); await b.close();
