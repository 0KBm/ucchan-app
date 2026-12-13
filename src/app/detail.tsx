// くわしく（見本 11〜14）：きょうの予報（図）・がんばれた日（カレンダー）・水槽の中・記録
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useApp } from '../state';
import { Card, Eyebrow, Screen, Sec, Title, tap } from '../components';
import { durHM } from '../logic/day';
import { DEMO_PRESSURE, gaugesOf, tankTiles } from '../logic/detail';
import { ACTS, MUSIC } from '../content/acts';
import { Gauges, PressureChart } from '../detail/Forecast';
import { Calendar } from '../detail/Calendar';
import { C, T } from '../theme';
import type { DayRecord } from '../model';

const WK = '日月火水木金土';
const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const shift = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function DetailScreen() {
  const { days, today, todayRec, todayCond, forecast, weather, demo } = useApp();
  const [sel, setSel] = useState(today); // ページの日（‹ › で動かす）
  const [calSel, setCalSel] = useState(today); // カレンダーで選んだ日（下の式だけ変わる。見本と同じ）
  const isToday = sel === today;
  const oldest = days[0]?.date ?? today;
  const rec: DayRecord | undefined = days.find((d) => d.date === sel);
  const d = new Date(`${sel}T12:00:00`);
  const daysAgo = Math.round((new Date(`${today}T12:00:00`).getTime() - d.getTime()) / 86400000);
  const now = new Date();

  const nav = (label: string, on: boolean, n: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !on }}
      onPress={() => {
        if (!on) return;
        tap();
        const next = shift(sel, n);
        setSel(next);
        setCalSel(next);
      }}
      style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.3 }}
    >
      <Text style={{ fontSize: 24, color: C.text3 }}>{n < 0 ? '‹' : '›'}</Text>
    </Pressable>
  );

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 4 }}>
        <View>
          <Eyebrow>{isToday ? 'きょう' : daysAgo === 1 ? 'きのう' : `${daysAgo}日前`}</Eyebrow>
          <Title>{`${d.getMonth() + 1}月${d.getDate()}日(${WK[d.getDay()]})`}</Title>
        </View>
        <View style={{ flexDirection: 'row', gap: 4, marginBottom: 6 }}>
          {nav('前の日', sel > oldest, -1)}
          {nav('次の日', !isToday, 1)}
        </View>
      </View>

      {isToday ? (
        <>
          <Sec>きょうの予報</Sec>
          <Card style={{ paddingTop: 14, paddingHorizontal: 10, paddingBottom: 12 }}>
            <Gauges items={gaugesOf(forecast, todayRec.water.length)} />
            <View style={{ marginTop: 14, paddingTop: 10, borderTopWidth: 0.5, borderTopColor: C.line }}>
              <PressureChart P={weather?.pressure24 ?? DEMO_PRESSURE} nowH={now.getHours() + now.getMinutes() / 60} />
            </View>
          </Card>
        </>
      ) : null}

      <Sec>がんばれた日</Sec>
      <Calendar days={days} today={today} todayCond={todayCond} sel={calSel} onSelect={setCalSel} />

      {isToday ? (
        <>
          <Sec>水槽の中</Sec>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {tankTiles(weather, todayRec.water.length, days.slice(0, -1), todayCond.cond).map((t) => (
              <Card key={t.k} radius={20} style={{ width: '48.5%', flexGrow: 1, paddingTop: 13, paddingHorizontal: 14, paddingBottom: 14 }}>
                <Text style={{ fontSize: 13, color: C.sub, fontWeight: '600' }}>{t.k}</Text>
                <Text style={{ fontSize: 21, fontWeight: '700', marginTop: 4, lineHeight: 26, color: C.ink }}>{t.v}</Text>
                <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 4, lineHeight: 18 }}>{t.s}</Text>
              </Card>
            ))}
          </View>
        </>
      ) : null}

      <Sec>記録</Sec>
      <Log rec={rec} />
      {demo ? <Text style={[T.foot, { color: C.dim, marginTop: 12, marginHorizontal: 6 }]}>体のデータは見本です。Apple Watch とつなぐと、本物の記録になります。</Text> : null}
    </Screen>
  );
}

// 記録：その日の出来事を新しい順に（左に色の縦線、名前、時刻と出どころ、右に時間や回数）
function Log({ rec }: { rec: DayRecord | undefined }) {
  const log: { at: number; color: string; title: string; sub: string; right: string }[] = [];
  if (rec) {
    for (const r of rec.relax) {
      const music = MUSIC.find((m) => m.key === r.music);
      log.push({ at: toMin(r.from), color: C.log.relax, title: `${ACTS[r.act].name}${music && music.key !== 'none' ? ' · ' + music.name : ''}`, sub: `${r.from} – ${r.to} · iPhone`, right: durHM(r.min) });
    }
    for (const w of rec.water) log.push({ at: toMin(w.at), color: C.log.water, title: `水 · ${w.from === 'widget' ? 'ウィジェットから' : 'アプリから'}`, sub: w.at, right: '1回' });
    for (const o of rec.outings) log.push({ at: toMin(o.from), color: C.log.light, title: '外に出た · 位置情報', sub: `${o.from} – ${o.to}`, right: durHM(o.min) });
    if (rec.sleepH) log.push({ at: rec.sleepFrom ? toMin(rec.sleepFrom) % 720 : -1, color: C.log.sleep, title: 'ねむり · Apple Watch', sub: rec.sleepFrom && rec.sleepTo ? `${rec.sleepFrom} – ${rec.sleepTo}` : 'その朝まで', right: durHM(rec.sleepH * 60) });
  }
  log.sort((a, b) => b.at - a.at);
  if (!log.length)
    return (
      <Card style={{ padding: 16 }}>
        <Text style={{ fontSize: 13.5, color: C.dim, textAlign: 'center' }}>この日の記録はまだありません</Text>
      </Card>
    );
  return (
    <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
      {log.map((l, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 0.5 : 0, borderTopColor: C.line }} accessible accessibilityLabel={`${l.title}、${l.sub}、${l.right}`}>
          <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: l.color }} />
          <View style={{ flex: 1 }}>
            <Text style={[T.itemTitle, { color: C.ink }]}>{l.title}</Text>
            <Text style={[T.itemSub, { color: C.sub, marginTop: 2, fontVariant: ['tabular-nums'] }]}>{l.sub}</Text>
          </View>
          <Text style={{ fontSize: 18, color: C.ink, fontVariant: ['tabular-nums'] }}>{l.right}</Text>
        </View>
      ))}
    </Card>
  );
}
