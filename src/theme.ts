// 色・余白・文字（docs/SPEC.md 5章と、見本 docs/prototype/src/template.html の CSS から写したもの）
// アプリ全体はダークモードだけ。
import { Platform } from 'react-native';

export const C = {
  // 背景：縦のグラデーション（上 → 60% のところで下の色）
  bgTop: '#16202b',
  bgBottom: '#0b1117',
  ink: '#eef2f5', // 文字
  sub: '#93a1ad', // 補助
  dim: '#6f7d89', // 薄い
  text2: '#b7c3cc', // カードの中の説明
  text3: '#c3ccd3', // 矢印・選ばれていないタブなど
  text4: '#c8d2d9', // 研究メモの本文
  future: '#55626d', // これからの日・まだの図鑑
  line: 'rgba(255,255,255,0.09)',
  amber: '#e6b86a',
  drop: '#7fb8ff',
  btn: '#e9edf2', // 白いボタン
  btnInk: '#0d141a', // 白いボタンの文字
  fill: 'rgba(255,255,255,0.1)', // 丸い小さなボタン
  seg: 'rgba(255,255,255,0.08)', // 区切りボタンの台
  segOn: 'rgba(255,255,255,0.2)',
  card: 'rgba(255,255,255,0.055)',
  cardEdge: 'rgba(255,255,255,0.08)',
  glass: 'rgba(16,25,32,0.58)',
  glassEdge: 'rgba(255,255,255,0.13)',
  scrim: 'rgba(0,0,0,0.35)',
  switchOn: '#34c759',
  switchOff: 'rgba(255,255,255,0.18)',
  tank: '#0c1c1f', // 水槽の絵が出るまでの色
  // がんばれた日
  green: '#4cd27a',
  yellow: '#f2c94c',
  red: '#ff6b6b',
  // 予報のメーター
  gauge: { dizzy: '#ffb340', water: '#7fb8ff', autonomic: '#4cd27a', iron: '#9aa6b0' },
  // 記録の縦線
  log: { sleep: '#a99cf2', light: '#f0b860', relax: '#4cd27a', water: '#7fb8ff' },
};

// 角丸
export const R = {
  card: 22,
  nameCard: 24,
  bottomCard: 26,
  pick: 22,
  list: 20, // 設定のまとまり
  sheet: 28,
  toast: 18,
};

// ガラス（expo-blur）：ぼかし 18 ＋ 色の層 ＋ 0.5pt の白い縁
// expo-blur の intensity は 1〜100。Web では intensity × 0.2px のぼかしになるので、18px ≒ 90。
export const GLASS = { intensity: 90, tint: 'dark' as const };

// 余白
export const SPACE = {
  side: 16, // 画面の左右
  topExtra: 6, // セーフエリア（最低14）の下に足す
  topMin: 14,
  bottom: 120, // タブバーの分
};

// iPhone では何も指定しないとシステムフォント（英数字は SF Pro、日本語はヒラギノ角ゴシック）になる。
// Web で確かめるときだけ、同じ並びのフォントを指定する。
const family =
  Platform.OS === 'web'
    ? { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Hiragino Sans", "Hiragino Kaku Gothic ProN", Inter, "Noto Sans JP", sans-serif' }
    : {};

const base = {
  title: { fontSize: 34, lineHeight: 39, fontWeight: '300' as const, letterSpacing: 0.34 }, // 大見出し・細字
  eyebrow: { fontSize: 13, lineHeight: 20, fontWeight: '600' as const }, // 大見出しの上
  sec: { fontSize: 13, lineHeight: 20, fontWeight: '600' as const }, // 区切りの見出し（薄い色）
  body: { fontSize: 16, lineHeight: 25 },
  row: { fontSize: 16, lineHeight: 22 },
  rowValue: { fontSize: 15, lineHeight: 20 },
  itemTitle: { fontSize: 15.5, lineHeight: 22, fontWeight: '600' as const },
  itemSub: { fontSize: 12.5, lineHeight: 18 },
  sheetTitle: { fontSize: 22, lineHeight: 28, fontWeight: '300' as const },
  name: { fontSize: 29, lineHeight: 33, fontWeight: '300' as const }, // 名前カード
  cardTitle: { fontSize: 16, lineHeight: 22, fontWeight: '700' as const },
  cardText: { fontSize: 13.5, lineHeight: 20, fontWeight: '400' as const },
  small: { fontSize: 12.5, lineHeight: 18 },
  foot: { fontSize: 12.5, lineHeight: 20 },
  button: { fontSize: 15, lineHeight: 20, fontWeight: '700' as const },
  toast: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const },
};
export const T = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...family, ...v }])) as typeof base;
