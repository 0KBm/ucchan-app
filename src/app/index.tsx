import { useState } from 'react';
import { LayoutAnimation, Pressable, RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import type { SFSymbol } from 'expo-symbols';
import { useApp } from '../state';
import { statusColor, type, useTheme, type Theme } from '../theme';
import { Button, Chip, Group, IconTile, Sep, Sym, tap } from '../components';
import { statusLabel, type Card } from '../forecast';
import { TownView } from '../TownView';
import { moodOf } from '../town';
import { jpDate } from '../dates';

const SKY: Record<'good' | 'fair' | 'caution', { ios: SFSymbol; md: string }> = {
  good: { ios: 'sun.max.fill', md: 'sunny' },
  fair: { ios: 'cloud.sun.fill', md: 'partly_cloudy_day' },
  caution: { ios: 'cloud.rain.fill', md: 'rainy' },
};

const ICON: Record<Card['key'], { ios: SFSymbol; md: string; color: (t: Theme) => string }> = {
  autonomic: { ios: 'waveform.path.ecg', md: 'monitor_heart', color: (t) => t.pink },
  dizzy: { ios: 'figure.stand', md: 'accessibility_new', color: (t) => t.orange },
  water: { ios: 'drop.fill', md: 'water_drop', color: (t) => t.blue },
  iron: { ios: 'testtube.2', md: 'science', color: (t) => t.indigo },
};

const pad = (n: number) => String(n).padStart(2, '0');

export default function Today() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { forecast: f, town, busy, notice, settings, waterToday, refresh, shiftTime, drink } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const W = Math.min(width, 700) - 32;

  const toggle = (k: string) => {
    tap();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => (o === k ? null : k));
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 96, paddingHorizontal: 16, width: '100%', maxWidth: 700, alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={refresh} />}
    >
      <Text style={[type.foot, { color: t.label2, fontWeight: '600' }]}>{jpDate(new Date())}</Text>
      <Text style={[type.largeTitle, { color: t.label }]}>今日</Text>

      {/* 体調予報 */}
      <View style={{ marginTop: 16, backgroundColor: t.cell, borderRadius: 22, padding: 20 }}>
        {f ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Sym ios={SKY[f.overall].ios} md={SKY[f.overall].md} size={48} color={f.overall === 'good' ? t.orange : f.overall === 'fair' ? t.gray : t.blue} weight="regular" />
              <View style={{ flex: 1 }}>
                <Text style={[type.foot, { color: t.label2, fontWeight: '600' }]}>体調予報</Text>
                <Text style={[type.title1, { color: t.label }]}>{f.headline}</Text>
              </View>
            </View>
            {f.reasons.length ? (
              <View style={{ marginTop: 14, gap: 6 }}>
                {f.reasons.map((r) => (
                  <View key={r} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: statusColor(f.overall, t), marginTop: 7 }} />
                    <Text style={[type.sub, { color: t.label, flex: 1 }]}>{r}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
              {f.actions.map((a) => (
                <Chip key={a} label={a} color={statusColor(f.overall, t)} />
              ))}
            </View>
          </>
        ) : (
          <Text style={[type.body, { color: t.label2 }]}>データを集めています…</Text>
        )}
      </View>

      {/* 町への入り口 */}
      {town && f ? (
        <Pressable
          onPress={() => {
            tap();
            router.navigate('/town');
          }}
          style={({ pressed }) => ({ marginTop: 16, borderRadius: 22, overflow: 'hidden', opacity: pressed ? 0.85 : 1 })}
          accessibilityRole="button"
          accessibilityLabel={`からだの町、${town.rank}、レベル${town.level}`}
        >
          <TownView town={town} mood={moodOf(f.overall)} width={W} height={190} />
          <View style={{ position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.38)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 }}>
            <Text style={[type.sub, { color: '#fff', fontWeight: '600' }]}>
              からだの町・{town.rank} Lv.{town.level}
            </Text>
            <Sym ios="chevron.right" md="chevron_right" size={12} color="#fff" weight="bold" />
          </View>
        </Pressable>
      ) : null}

      {/* くわしく */}
      {f ? (
        <Group header="くわしく">
          {f.cards.map((c, idx) => {
            const ic = ICON[c.key];
            const isOpen = open === c.key;
            const col = statusColor(c.status, t);
            return (
              <View key={c.key}>
                {idx ? <Sep /> : null}
                <Pressable onPress={() => toggle(c.key)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 52, backgroundColor: pressed ? t.fill : 'transparent' })} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
                  <IconTile ios={ic.ios} md={ic.md} bg={ic.color(t)} />
                  <Text style={[type.body, { color: t.label, flex: 1 }]}>{c.title}</Text>
                  <Text style={[type.sub, { color: col, fontWeight: '600' }]}>{statusLabel[c.status]}</Text>
                  <View style={{ transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }}>
                    <Sym ios="chevron.right" md="chevron_right" size={13} color={t.label3} weight="semibold" />
                  </View>
                </Pressable>
                {isOpen ? (
                  <View style={{ paddingLeft: 58, paddingRight: 16, paddingBottom: 16, gap: 6 }}>
                    <Text style={[type.headline, { color: t.label }]}>{c.label}</Text>
                    <Text style={[type.sub, { color: t.label2 }]}>{c.detail}</Text>
                    {c.key === 'water' ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        {f.waterTimes.map((w) => (
                          <Chip key={w} label={w} color={t.blue} />
                        ))}
                      </View>
                    ) : null}
                    <Text style={[type.sub, { color: t.label, marginTop: 4 }]}>今日：{c.advice}</Text>
                    {c.note ? <Text style={[type.foot, { color: t.label2 }]}>{c.note}</Text> : null}
                    {c.key === 'water' ? (
                      <View style={{ marginTop: 8, alignSelf: 'flex-start' }}>
                        <Button title={waterToday ? `飲んだ（今日${waterToday}回）` : '飲んだ'} tint={t.blue} onPress={drink} />
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Group>
      ) : null}

      {notice ? <Text style={[type.foot, { color: t.red, marginTop: 12, marginHorizontal: 16 }]}>{notice}</Text> : null}

      {/* 通知 */}
      <Group header="通知" footer="朝の予報と、水分のお知らせが届きます。">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 56 }}>
          <IconTile ios="bell.fill" md="notifications" bg={t.red} />
          <Text style={[type.body, { color: t.label, flex: 1 }]}>朝の体調予報</Text>
          <Text style={[type.body, { color: t.label2, fontVariant: ['tabular-nums'] }]}>
            {settings.hour}:{pad(settings.minute)}
          </Text>
          <View style={{ flexDirection: 'row', backgroundColor: t.fill, borderRadius: 9, overflow: 'hidden' }}>
            <Pressable onPress={() => { tap(); shiftTime(-15); }} accessibilityLabel="15分早くする" style={({ pressed }) => ({ width: 46, height: 34, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
              <Sym ios="minus" md="remove" size={16} color={t.label} weight="semibold" />
            </Pressable>
            <View style={{ width: 1, backgroundColor: t.sep, marginVertical: 8 }} />
            <Pressable onPress={() => { tap(); shiftTime(15); }} accessibilityLabel="15分遅くする" style={({ pressed }) => ({ width: 46, height: 34, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
              <Sym ios="plus" md="add" size={16} color={t.label} weight="semibold" />
            </Pressable>
          </View>
        </View>
      </Group>

      {f ? <Text style={[type.foot, { color: t.label2, marginTop: 24, marginHorizontal: 16 }]}>{f.dataNote}</Text> : null}
      <Text style={[type.foot, { color: t.label2, marginTop: 8, marginHorizontal: 16 }]}>
        この予報は診断ではなく、あなたの「いつも」と比べた目安です。体調が悪いときは無理をせず、必要なら医療機関に相談してください。
      </Text>
    </ScrollView>
  );
}
