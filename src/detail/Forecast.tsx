// きょうの予報（見本 11）：メーター4つ（270°の輪）と気圧のグラフ。文字を減らして図で見せる。
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { CHART, GAUGE, pressureChart, type Gauge } from '../logic/detail';
import { C } from '../theme';

// 輪の中のアイコン（見本の GI をそのまま）
function Icon({ k }: { k: Gauge['key'] }) {
  if (k === 'dizzy')
    return (
      <>
        <Circle cx={32} cy={22} r={3.2} fill="#ffb340" />
        <Path d="M32 26v10M27 31l5-3 5 3M29 44l3-8 3 8" fill="none" stroke="#ffb340" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  if (k === 'water') return <Path d="M32 19s-7 8.5-7 13.3a7 7 0 0 0 14 0C39 27.5 32 19 32 19Z" fill="#7fb8ff" />;
  if (k === 'autonomic')
    return (
      <>
        <Path d="M32 43s-10-6-10-12.5A5.5 5.5 0 0 1 32 27a5.5 5.5 0 0 1 10 3.5C42 37 32 43 32 43Z" fill="none" stroke="#4cd27a" strokeWidth={2.2} />
        <Path d="M24 33h5l2-3 3 6 2-3h4" fill="none" stroke="#4cd27a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  return (
    <SvgText x={32} y={38} textAnchor="middle" fontSize={14} fontWeight="700" fill="#9aa6b0">
      Fe
    </SvgText>
  );
}

export function Gauges({ items }: { items: Gauge[] }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {items.map((g) => (
        <View key={g.key} style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={`${g.label}、${g.value}`}>
          <Svg width={62} height={62} viewBox="0 0 64 64">
            <G rotation={135} origin="32, 32">
              <Circle cx={32} cy={32} r={GAUGE.r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={GAUGE.stroke} strokeLinecap="round" strokeDasharray={`${GAUGE.full.toFixed(1)} ${GAUGE.circ.toFixed(1)}`} />
              <Circle cx={32} cy={32} r={GAUGE.r} fill="none" stroke={g.color} strokeWidth={GAUGE.stroke} strokeLinecap="round" strokeDasharray={`${GAUGE.arc(g.frac).toFixed(1)} ${GAUGE.circ.toFixed(1)}`} />
            </G>
            <Icon k={g.key} />
          </Svg>
          <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', lineHeight: 19, color: g.textColor }}>
            {g.value}
          </Text>
          <Text style={{ fontSize: 12, color: C.sub, fontWeight: '600', marginTop: 1 }}>{g.label}</Text>
        </View>
      ))}
    </View>
  );
}

const F = { fontSize: 11, fontWeight: '700' as const };

export function PressureChart({ P, nowH }: { P: number[]; nowH: number }) {
  const c = pressureChart(P, nowH);
  const path = c.points.map(([x, y], h) => `${h ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const desc = c.band ? `きょうの気圧。${c.band.from}時から${c.band.to}時に下がります` : 'きょうの気圧。大きな変化はありません';
  return (
    <View accessible accessibilityLabel={desc}>
      <Svg width="100%" viewBox={`0 0 ${CHART.w} ${CHART.h}`} style={{ aspectRatio: CHART.w / CHART.h }}>
        {c.band ? (
          <>
            <Rect x={c.band.x0} y={CHART.bandTop} width={c.band.x1 - c.band.x0} height={CHART.bandH} rx={6} fill="rgba(255,179,64,0.13)" />
            <SvgText x={(c.band.x0 + c.band.x1) / 2} y={24} textAnchor="middle" {...F} fill="#ffb340">
              {c.band.label}
            </SvgText>
          </>
        ) : null}
        {[6, 12, 18].map((h) => (
          <Line key={h} x1={c.X(h)} x2={c.X(h)} y1={10} y2={80} stroke="rgba(255,255,255,0.07)" />
        ))}
        <Path d={path} fill="none" stroke="#c3ccd3" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
        <Line x1={c.now.x} x2={c.now.x} y1={10} y2={80} stroke="#fff" strokeWidth={1.5} />
        <Circle cx={c.now.x} cy={c.now.y} r={3.5} fill="#fff" />
        <SvgText x={10} y={8} {...F} fill="#93a1ad">
          気圧
        </SvgText>
        <SvgText x={310} y={8} textAnchor="end" {...F} fill="#93a1ad">
          {c.change}
        </SvgText>
        {[0, 6, 12, 18, 24].map((h) => (
          <SvgText key={h} x={c.X(h)} y={96} textAnchor="middle" fontSize={11} fill="#6f7d89">
            {String(h)}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}
