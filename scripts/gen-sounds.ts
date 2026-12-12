/// <reference types="node" />
// 音のファイルを作る（npx tsx scripts/gen-sounds.ts）
// assets/sounds/ に WAV を書き出し、それぞれ何倍に大きくしたかを src/audio/levels.ts に書く。
// 再生するときは「見本の音量 ÷ その倍率」で鳴らすので、見本と同じ大きさのつりあいになる。
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BLOOP_FREQS, SR, normalize, renderBed, renderBloop, wav } from './lib/synth';

const root = join(__dirname, '..');
const dir = join(root, 'assets', 'sounds');
mkdirSync(dir, { recursive: true });

const levels: Record<string, number> = {};
const seeds = { water: 11, river: 23, rain: 37 };
for (const kind of ['water', 'river', 'rain'] as const) {
  const n = normalize(renderBed(kind, seeds[kind]), 0.9);
  writeFileSync(join(dir, `${kind}.wav`), wav(n.data, SR[kind]));
  levels[kind] = n.gain;
  console.log(`${kind}.wav  ${(n.data.length / SR[kind]).toFixed(2)}秒  ×${n.gain.toFixed(3)}`);
}
BLOOP_FREQS.forEach((f, i) => {
  const n = normalize(renderBloop(f, SR.bloop), 0.9);
  writeFileSync(join(dir, `bloop-${i + 1}.wav`), wav(n.data, SR.bloop));
  levels[`bloop${i + 1}`] = n.gain;
  console.log(`bloop-${i + 1}.wav  ${f}Hz  ×${n.gain.toFixed(3)}`);
});

const ts = `// scripts/gen-sounds.ts が作るファイル（手で書きかえない）
// それぞれの音を、作るときに何倍に大きくしたか。鳴らすときは「見本の音量 ÷ この値」にする。
export const LEVELS = ${JSON.stringify(levels, null, 2).replace(/"(\w+)":/g, '$1:')} as const;
`;
writeFileSync(join(root, 'src', 'audio', 'levels.ts'), ts);
console.log('src/audio/levels.ts');
