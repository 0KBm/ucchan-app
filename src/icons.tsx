// 見本の SVG アイコンをそのまま写したもの（react-native-svg）
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Tod } from './model';
import { C } from './theme';

const S = { fill: 'none', stroke: C.ink, strokeWidth: 1.8 } as const;

export const ZukanIcon = ({ size = 22 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M3 5h4v15H3zM9 4h4v16H9zM15.5 5.2l3.6-1 3 14.6-3.6 1z" {...S} strokeLinejoin="round" />
  </Svg>
);

export const NewsIcon = ({ size = 22 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={5} y={4} width={15} height={16} rx={2.5} {...S} strokeLinejoin="round" />
    <Path d="M5 9H3v8a3 3 0 0 0 3 3M9 8h7M9 12h7M9 16h5" {...S} strokeLinejoin="round" />
  </Svg>
);

export const TodIcon = ({ tod, size = 22 }: { tod: Tod; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    {tod === 'morning' ? (
      <>
        <Path d="M4 17h16M7 13a5 5 0 0 1 10 0" fill="none" stroke={C.ink} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M12 4v3M5 8l2 2M19 8l-2 2" stroke={C.ink} strokeWidth={1.8} strokeLinecap="round" />
      </>
    ) : tod === 'day' ? (
      <>
        <Circle cx={12} cy={12} r={4} fill={C.ink} />
        <Path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke={C.ink} strokeWidth={1.8} strokeLinecap="round" />
      </>
    ) : tod === 'evening' ? (
      <Path d="M3 16h18M6 20h12M7 16a5 5 0 0 1 10 0" fill="none" stroke={C.amber} strokeWidth={1.8} strokeLinecap="round" />
    ) : (
      <Path d="M15 3.5A8.5 8.5 0 1 0 20.5 15 7 7 0 0 1 15 3.5Z" fill={C.ink} />
    )}
  </Svg>
);

// 下のカードの予報アイコン（気圧計）
export const PressureIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 20 20">
    <Path d="M3 14a7 7 0 1 1 14 0" fill="none" stroke={C.amber} strokeWidth={1.8} strokeLinecap="round" />
    <Path d="M10 14l-3.2-4.2" fill="none" stroke={C.amber} strokeWidth={1.8} strokeLinecap="round" />
    <Circle cx={10} cy={14} r={1.3} fill={C.amber} />
  </Svg>
);

// 水のしずく（12×16）
export const Drop = ({ filled }: { filled: boolean }) => (
  <Svg width={12} height={16} viewBox="0 0 10 13">
    <Path d="M5 1C5 1 1.2 5.8 1.2 8.5A3.8 3.8 0 0 0 8.8 8.5C8.8 5.8 5 1 5 1Z" fill={filled ? C.drop : 'none'} stroke={C.drop} strokeWidth={1.4} />
  </Svg>
);
