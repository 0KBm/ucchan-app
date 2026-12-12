/// <reference types="node" />
// 見本の pixel.js と tank.js を Node で動かす（テストで、移植した絵と1ピクセルずつ見比べるため）
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function loadPrototype(): { PX: any; TK: any; SC: any } {
  const dir = join(__dirname, '..', '..', 'docs', 'prototype', 'src');
  const ctx: Record<string, unknown> = { Math, Map, Set, Uint8ClampedArray, Array, Object, Number, String, JSON };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['pixel.js', 'scenes.js', 'tank.js']) vm.runInContext(readFileSync(join(dir, f), 'utf8'), ctx, { filename: f });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { PX: ctx.PX, TK: ctx.TK, SC: ctx.SC } as any;
}
