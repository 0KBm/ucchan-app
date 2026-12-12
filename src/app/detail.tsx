// くわしく。Phase 1 は見出しと記録だけ。予報の図・カレンダー・水槽の中は Phase 5。
import { Text, View } from 'react-native';
import { useApp } from '../state';
import { Card, Eyebrow, Screen, Sec, Title } from '../components';
import { durHM } from '../logic/day';
import { ACTS, MUSIC } from '../content/acts';
import { C, T } from '../theme';

const WK = '日月火水木金土';
const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export default function DetailScreen() {
  const { todayRec, today } = useApp();
  const d = new Date(`${today}T12:00:00`);

  // 記録：今日の出来事を新しい順に
  const log: { at: number; color: string; title: string; sub: string; right: string }[] = [];
  for (const r of todayRec.relax) {
    const music = MUSIC.find((m) => m.key === r.music);
    log.push({ at: toMin(r.from), color: C.log.relax, title: `${ACTS[r.act].name}${music && music.key !== 'none' ? ' · ' + music.name : ''}`, sub: `${r.from} – ${r.to} · iPhone`, right: durHM(r.min) });
  }
  for (const w of todayRec.water) log.push({ at: toMin(w.at), color: C.log.water, title: `水 · ${w.from === 'widget' ? 'ウィジェットから' : 'アプリから'}`, sub: w.at, right: '1回' });
  for (const o of todayRec.outings) log.push({ at: toMin(o.from), color: C.log.light, title: '外に出た · 位置情報', sub: `${o.from} – ${o.to}`, right: durHM(o.min) });
  if (todayRec.sleepFrom && todayRec.sleepTo && todayRec.sleepH) log.push({ at: toMin(todayRec.sleepFrom) % 720, color: C.log.sleep, title: 'ねむり · Apple Watch', sub: `${todayRec.sleepFrom} – ${todayRec.sleepTo}`, right: durHM(todayRec.sleepH * 60) });
  log.sort((a, b) => b.at - a.at);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 4 }}>
        <View>
          <Eyebrow>きょう</Eyebrow>
          <Title>{`${d.getMonth() + 1}月${d.getDate()}日(${WK[d.getDay()]})`}</Title>
        </View>
        <View style={{ flexDirection: 'row', gap: 4, marginBottom: 6 }}>
          <Text style={{ width: 40, height: 40, textAlign: 'center', lineHeight: 40, fontSize: 24, color: C.text3 }}>‹</Text>
          <Text style={{ width: 40, height: 40, textAlign: 'center', lineHeight: 40, fontSize: 24, color: C.text3 }}>›</Text>
        </View>
      </View>

      <Sec>きょうの予報</Sec>
      <Placeholder text="メーター4つと気圧のグラフが入ります（Phase 5）" />
      <Sec>がんばれた日</Sec>
      <Placeholder text="カレンダーと「色のきまり」が入ります（Phase 5）" />
      <Sec>水槽の中</Sec>
      <Placeholder text="水温・水の澄み・苔・元気のタイルが入ります（Phase 5）" />

      <Sec>記録</Sec>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {log.map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 0.5 : 0, borderTopColor: C.line }}>
            <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: l.color }} />
            <View style={{ flex: 1 }}>
              <Text style={[T.itemTitle, { color: C.ink }]}>{l.title}</Text>
              <Text style={[T.itemSub, { color: C.sub, marginTop: 2, fontVariant: ['tabular-nums'] }]}>{l.sub}</Text>
            </View>
            <Text style={{ fontSize: 18, color: C.ink, fontVariant: ['tabular-nums'] }}>{l.right}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

function Placeholder({ text }: { text: string }) {
  return (
    <Card style={{ padding: 16, minHeight: 96, justifyContent: 'center' }}>
      <Text style={[T.small, { color: C.dim, textAlign: 'center' }]}>{text}</Text>
    </Card>
  );
}
