// タブのアイコン（見本 app.js の TABS の線画）を PNG にする（npx tsx scripts/gen-tab-icons.ts）
// 24pt の正方形を @1x・@2x・@3x で書き出す。色はタブ側で塗る（renderingMode="template"）ので白一色。
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ICONS: Record<string, string> = {
  tank: '<path d="M3 13c3-4.5 7-6 10.5-6S19.5 9 21 13c-1.5 4-4 6-7.5 6S6 17.5 3 13Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="11.5" r="1.2" fill="currentColor"/><path d="M6 13.5c2.5 1.2 5 1.4 8 .6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  relax:
    '<circle cx="12" cy="5.2" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 10.5c3 1.6 5 2.2 7.5 2.2s4.5-.6 7.5-2.2M12 12.7v4.6M7.5 22l4.5-4.7 4.5 4.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  detail: '<path d="M5 20v-6M10 20V9M15 20v-8M20 20V5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  settings:
    '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
};

const out = join(__dirname, '..', 'assets', 'tabs');
mkdirSync(out, { recursive: true });
for (const [name, body] of Object.entries(ICONS)) {
  for (const s of [1, 2, 3]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" color="#ffffff">${body}</svg>`;
    const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: s }, background: 'rgba(0,0,0,0)' }).render().asPng();
    const file = join(out, `${name}${s === 1 ? '' : `@${s}x`}.png`);
    writeFileSync(file, png);
    console.log(file, png.length);
  }
}
