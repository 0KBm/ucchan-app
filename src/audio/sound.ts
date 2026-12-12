// 音を鳴らす（expo-audio）。水の中の音・ポコッ・リラックスの音楽。
// オーディオセッションは「ほかのアプリと混ぜる・消音スイッチに従う」。アプリが裏に回ったら止める。
// 音量はここの定数にまとめてある（音を作り直さずに調整できる）。
import { AppState, Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { LEVELS } from './levels';

export const VOLUME = {
  ambientTank: 0.22, // いきものの画面
  ambientOther: 0.12, // ほかのタブ
  music: 0.26, // セッション中の音楽
  preview: 0.2, // 音楽の試聴
  bubbleMin: 0.05, // 見えている泡のポコッ（0.05〜0.08）
  bubbleMax: 0.08,
  quietBloop: 0.035, // ときどき鳴る小さなポコッ
};
// 音量が変わる速さ（見本の WebAudio の setTargetAtTime の時定数、秒）
const TAU = { fadeIn: 0.6, fadeOut: 0.35, level: 0.5 };
const MAX_BLOOPS = 3; // 同時に鳴らすポコッ

export type BedKind = 'water' | 'river' | 'rain';
const SOURCES = {
  water: require('../../assets/sounds/water.wav'),
  river: require('../../assets/sounds/river.wav'),
  rain: require('../../assets/sounds/rain.wav'),
  bloops: [
    require('../../assets/sounds/bloop-1.wav'),
    require('../../assets/sounds/bloop-2.wav'),
    require('../../assets/sounds/bloop-3.wav'),
    require('../../assets/sounds/bloop-4.wav'),
    require('../../assets/sounds/bloop-5.wav'),
    require('../../assets/sounds/bloop-6.wav'),
  ],
};

// ---- 音量をなめらかに変える（ループする音） ----
type Bed = { kind: BedKind; player: AudioPlayer; v: number; target: number; tau: number; dispose: boolean };
const beds = new Set<Bed>();
let timer: ReturnType<typeof setInterval> | null = null;
let last = 0;
const STEP_MS = 50;

function tick() {
  const now = Date.now();
  const dt = Math.min(0.2, (now - last) / 1000);
  last = now;
  for (const b of beds) {
    b.v += (b.target - b.v) * (1 - Math.exp(-dt / b.tau));
    if (Math.abs(b.target - b.v) < 0.0005) b.v = b.target;
    b.player.volume = Math.max(0, Math.min(1, b.v / LEVELS[b.kind]));
    if (b.v <= 0.0005 && b.target === 0) {
      b.player.pause();
      if (b.dispose) {
        b.player.remove();
        beds.delete(b);
      }
    }
  }
  const moving = [...beds].some((b) => b.v !== b.target);
  if (!moving && timer) {
    clearInterval(timer);
    timer = null;
  }
}
function kick() {
  if (timer) return;
  last = Date.now();
  timer = setInterval(tick, STEP_MS);
}
function makeBed(kind: BedKind, dispose: boolean): Bed {
  const player = createAudioPlayer(SOURCES[kind]);
  player.loop = true;
  player.volume = 0;
  const b: Bed = { kind, player, v: 0, target: 0, tau: TAU.fadeIn, dispose };
  beds.add(b);
  return b;
}
function fadeTo(b: Bed, target: number, tau: number) {
  b.target = target;
  b.tau = tau;
  if (target > 0 && foreground && !b.player.playing) b.player.play();
  kick();
}

// ---- 状態 ----
let ready = false;
let enabled = true; // 設定の「水の中の音」
let scene: 'tank' | 'other' = 'tank';
let musicOn = false; // セッションの音楽・試聴が鳴っている
let foreground = AppState.currentState === 'active' || Platform.OS === 'web';
let ambient: Bed | null = null;
let bloopPlayers: AudioPlayer[] = [];
let busyBloops = 0;

function ambientTarget() {
  if (!enabled || !foreground) return 0;
  if (musicOn) return 0;
  return scene === 'tank' ? VOLUME.ambientTank : VOLUME.ambientOther;
}
function applyAmbient(tau = TAU.level) {
  if (!ready) return;
  if (!ambient && ambientTarget() > 0) ambient = makeBed('water', false);
  if (ambient) fadeTo(ambient, ambientTarget(), ambient.v === 0 ? TAU.fadeIn : tau);
}

export const Sound = {
  // アプリの起動時に一度
  init() {
    if (ready) return;
    ready = true;
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
    AppState.addEventListener('change', (st) => {
      const fg = st === 'active';
      if (fg === foreground) return;
      foreground = fg;
      if (!fg) {
        // 裏に回ったらすぐ止める
        for (const b of beds) {
          b.v = 0;
          b.player.volume = 0;
          b.player.pause();
        }
      } else applyAmbient(TAU.fadeIn);
    });
    applyAmbient(TAU.fadeIn);
  },
  setEnabled(on: boolean) {
    enabled = on;
    applyAmbient();
  },
  setScene(s: 'tank' | 'other') {
    scene = s;
    applyAmbient();
  },
  get enabled() {
    return enabled;
  },

  // ポコッ（見えている泡）：最大3つ、少しずつずらして
  bubbles(n: number) {
    if (!enabled || !foreground || scene !== 'tank' || musicOn) return;
    for (let i = 0; i < Math.min(n, MAX_BLOOPS); i++) setTimeout(() => Sound.bloop(VOLUME.bubbleMin + Math.random() * (VOLUME.bubbleMax - VOLUME.bubbleMin)), i * 110 + Math.random() * 60);
  },
  // ときどきの小さなポコッ
  quiet() {
    if (!enabled || !foreground || scene !== 'tank' || musicOn) return;
    Sound.bloop(VOLUME.quietBloop);
  },
  bloop(vol: number) {
    if (!ready || busyBloops >= MAX_BLOOPS) return;
    if (!bloopPlayers.length) bloopPlayers = SOURCES.bloops.map((s) => createAudioPlayer(s));
    const i = Math.floor(Math.random() * bloopPlayers.length);
    const p = bloopPlayers[i];
    p.volume = Math.min(1, vol / LEVELS[`bloop${i + 1}` as keyof typeof LEVELS]);
    p.seekTo(0).catch(() => {});
    p.play();
    busyBloops++;
    setTimeout(() => (busyBloops = Math.max(0, busyBloops - 1)), 260);
  },

  // リラックスの音楽（セッション・試聴）。鳴っている間、水の中の音は小さくする
  startBed(kind: BedKind, vol: number) {
    if (!ready) Sound.init();
    musicOn = true;
    applyAmbient(TAU.fadeOut);
    const b = makeBed(kind, true);
    fadeTo(b, vol, TAU.fadeIn);
    return {
      stop() {
        fadeTo(b, 0, TAU.fadeOut);
        musicOn = [...beds].some((x) => x !== b && x !== ambient && x.target > 0);
        applyAmbient();
      },
    };
  },
};
