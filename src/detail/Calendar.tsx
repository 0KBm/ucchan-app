// がんばれた日（見本 11〜13）：月のカレンダー、色は「体調＋やったこと」、何かやった日は点。日をタップすると式。
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, tap } from '../components';
import { Sheet } from '../sheet';
import { CARE_LABEL, COND_LABEL, colorOf, type DayColor } from '../logic/day';
import { dayView, monthGrid, type DayView } from '../logic/detail';
import { C } from '../theme';
import type { Care, Cond, DayRecord } from '../model';

const COL: Record<DayColor, string> = { green: C.green, yellow: C.yellow, red: C.red };
const WK = '日月火水木金土';

type Props = {
  days: DayRecord[];
  today: string;
  todayCond: { cond: Cond; why: string };
  sel: string;
  onSelect: (date: string) => void;
};

export function Calendar({ days, today, todayCond, sel, onSelect }: Props) {
  const t = new Date(`${today}T12:00:00`);
  const [off, setOff] = useState(0); // 0：今月、-1：先月
  const base = new Date(t.getFullYear(), t.getMonth() + off, 1);
  const g = monthGrid(base.getFullYear(), base.getMonth());
  const byDate = new Map(days.map((d) => [d.date, d]));
  const view = (date: string): DayView | null => {
    const r = byDate.get(date);
    if (!r || date > today) return null;
    return dayView(r, date === today ? todayCond : undefined);
  };
  const [rule, setRule] = useState(false);
  const cellDate = (i: number) => `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
  const sd = new Date(`${sel}T12:00:00`);
  const sv = view(sel);

  const nav = (label: string, on: boolean, f: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !on }}
      onPress={() => {
        if (!on) return;
        tap();
        f();
      }}
      style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.3 }}
    >
      <Text style={{ fontSize: 24, color: C.text3 }}>{label === '前の月' ? '‹' : '›'}</Text>
    </Pressable>
  );

  return (
    <Card style={{ padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 20, fontWeight: '600', color: C.ink, marginLeft: 2 }}>{base.getMonth() + 1}月</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="色のきまり"
            onPress={() => {
              tap();
              setRule(true);
            }}
            style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.text3 }}>?</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 2 }}>
          {nav('前の月', off > -1, () => setOff(off - 1))}
          {nav('次の月', off < 0, () => setOff(off + 1))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
        {[...WK].map((w) => (
          <Text key={w} style={{ flex: 1, textAlign: 'center', fontSize: 11.5, color: C.dim, fontWeight: '600' }}>
            {w}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, marginHorizontal: -3 }}>
        {Array.from({ length: g.blanks }, (_, i) => (
          <View key={`b${i}`} style={{ width: `${100 / 7}%`, padding: 3 }} />
        ))}
        {Array.from({ length: g.days }, (_, i) => {
          const date = cellDate(i + 1);
          const v = view(date);
          const isToday = date === today;
          return (
            <View key={date} style={{ width: `${100 / 7}%`, padding: 3 }}>
              {v ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${base.getMonth() + 1}月${i + 1}日、${COLOR_WORD[v.color]}${v.care > 0 ? '、何かやった日' : ''}`}
                  onPress={() => {
                    tap();
                    onSelect(date);
                  }}
                  style={{
                    aspectRatio: 1,
                    borderRadius: 12,
                    backgroundColor: COL[v.color],
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: [{ scale: date === sel ? 1.08 : 1 }],
                    boxShadow: isToday ? `0 0 0 2px ${C.bgBottom}, 0 0 0 3.5px #ffffff` : undefined,
                  }}
                >
                  <Text style={{ fontSize: 14.5, fontWeight: '700', color: C.btnInk, fontVariant: ['tabular-nums'] }}>{i + 1}</Text>
                  {v.care > 0 ? <View style={{ position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(13,20,26,0.75)' }} /> : null}
                </Pressable>
              ) : (
                <View style={{ aspectRatio: 1, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.035)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 14.5, fontWeight: '500', color: C.future, fontVariant: ['tabular-nums'] }}>{i + 1}</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12, alignItems: 'center' }}>
        {(['green', 'yellow', 'red'] as const).map((c) => (
          <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 11, height: 11, borderRadius: 4, backgroundColor: COL[c] }} />
            <Text style={{ fontSize: 12, color: C.sub }}>{COLOR_WORD[c]}</Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.text3 }} />
          <Text style={{ fontSize: 12, color: C.sub }}>何かやった日</Text>
        </View>
      </View>

      {sv ? (
        <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 0.5, borderTopColor: C.line }}>
          <Text style={{ fontSize: 13, color: C.sub, fontWeight: '600', marginHorizontal: 2, marginBottom: 8 }}>
            {`${sd.getMonth() + 1}月${sd.getDate()}日(${WK[sd.getDay()]})`}
            {sel === today ? ' · きょう' : ''}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }} accessible accessibilityLabel={`体調 ${COND_LABEL[sv.cond]}、${sv.why}。やったこと ${CARE_LABEL[sv.care]}、${sv.did}。${COLOR_WORD[sv.color]}`}>
            <Chip small="体調" big={COND_LABEL[sv.cond]} em={sv.why} />
            <Text style={{ width: 14, textAlign: 'center', fontSize: 15, color: C.sub }}>＋</Text>
            <Chip small="やったこと" big={CARE_LABEL[sv.care]} em={sv.did} />
            <Text style={{ width: 14, textAlign: 'center', fontSize: 15, color: C.sub }}>＝</Text>
            <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: COL[sv.color] }} />
          </View>
        </View>
      ) : null}

      <Sheet visible={rule} onClose={() => setRule(false)}>
        <ColorRule />
      </Sheet>
    </Card>
  );
}

const COLOR_WORD: Record<DayColor, string> = { green: 'ととのえられた', yellow: 'まあまあ', red: 'しんどいまま' };

function Chip({ small, big, em }: { small: string; big: string; em: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, paddingVertical: 7, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,0.07)' }}>
      <Text style={{ fontSize: 11, color: C.sub, fontWeight: '600' }}>{small}</Text>
      <Text style={{ fontSize: 15, fontWeight: '700', lineHeight: 20, color: C.ink }}>{big}</Text>
      <Text style={{ fontSize: 11, color: C.dim, fontWeight: '500', marginTop: 2 }}>{em}</Text>
    </View>
  );
}

// 色のきまり（見本 13）
export function ColorRule() {
  const rows: [Cond, string][] = [
    [1, 'いい'],
    [0, 'ふつう'],
    [-1, 'よくない'],
  ];
  return (
    <View>
      <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '300', color: C.ink }}>
        色のきまり
      </Text>
      <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 6, lineHeight: 22 }}>
        その日の体調と、やったことの組み合わせで決まります。しんどい日にととのえたら、元気な日に何もしなかったのと同じ黄色。
      </Text>
      <View style={{ marginTop: 12, gap: 6 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <View style={{ width: 96 }} />
          {(['たくさん', 'すこし', 'なし'] as const).map((h) => (
            <Text key={h} style={{ flex: 1, textAlign: 'center', fontSize: 12.5, color: C.sub, fontWeight: '600' }}>
              {h}
            </Text>
          ))}
        </View>
        {rows.map(([c, n]) => (
          <View key={n} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Text style={{ width: 96, fontSize: 12.5, color: C.sub, fontWeight: '600' }}>体調 {n}</Text>
            {([2, 1, 0] as Care[]).map((k) => (
              <View key={k} style={{ flex: 1, height: 34, borderRadius: 10, backgroundColor: COL[colorOf(c, k)] }} accessibilityLabel={`体調${n}・やったこと${CARE_LABEL[k]}：${COLOR_WORD[colorOf(c, k)]}`} />
            ))}
          </View>
        ))}
      </View>
      <Text style={{ fontSize: 12.5, color: C.dim, lineHeight: 20, marginTop: 12, marginHorizontal: 6 }}>
        やったこと：リラックスの時間、水、外の光など。{'\n'}体調：睡眠、心拍変動、気圧などから。
      </Text>
    </View>
  );
}
