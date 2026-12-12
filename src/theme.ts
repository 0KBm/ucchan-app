// iOS のシステムカラーと文字サイズ（Apple のヒューマンインターフェイスガイドラインに合わせる）
import { Platform, useColorScheme } from 'react-native';
import type { Status } from './forecast';

const light = {
  dark: false,
  bg: '#F2F2F7', // systemGroupedBackground
  cell: '#FFFFFF', // secondarySystemGroupedBackground
  fill: '#E9E9EF',
  label: '#000000',
  label2: 'rgba(60,60,67,0.6)',
  label3: 'rgba(60,60,67,0.3)',
  sep: 'rgba(60,60,67,0.18)',
  blue: '#007AFF',
  green: '#34C759',
  orange: '#FF9500',
  red: '#FF3B30',
  pink: '#FF2D55',
  teal: '#30B0C7',
  indigo: '#5856D6',
  yellow: '#FFCC00',
  gray: '#8E8E93',
};
const dark: typeof light = {
  dark: true,
  bg: '#000000',
  cell: '#1C1C1E',
  fill: '#2C2C2E',
  label: '#FFFFFF',
  label2: 'rgba(235,235,245,0.6)',
  label3: 'rgba(235,235,245,0.3)',
  sep: 'rgba(84,84,88,0.6)',
  blue: '#0A84FF',
  green: '#30D158',
  orange: '#FF9F0A',
  red: '#FF453A',
  pink: '#FF375F',
  teal: '#40C8E0',
  indigo: '#5E5CE6',
  yellow: '#FFD60A',
  gray: '#8E8E93',
};
export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

// iPhone では何も指定しないとシステムフォント（英数字は SF Pro、日本語はヒラギノ角ゴシック）になる。
// Web で確かめるときだけ、同じ並びのフォントを指定する。
const family = Platform.OS === 'web' ? { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Hiragino Sans", "Hiragino Kaku Gothic ProN", Inter, "Noto Sans JP", sans-serif' } : {};

// 文字（Large Title 34 / Title2 22 / Headline 17 / Body 17 / Subheadline 15 / Footnote 13 / Caption 12）
const base = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' as const },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600' as const },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 17, lineHeight: 22 },
  callout: { fontSize: 16, lineHeight: 21 },
  sub: { fontSize: 15, lineHeight: 20 },
  foot: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 16 },
};
export const type = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...family, ...v }])) as typeof base;

export const statusColor = (s: Status, t: Theme) =>
  s === 'good' ? t.green : s === 'fair' ? t.orange : s === 'caution' ? t.red : s === 'info' ? t.blue : t.gray;
