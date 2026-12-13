// シートの中身：図鑑・できごと・名前を変える（見本 app.js の b-zukan・b-news・s-name）
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Card, Pill } from './components';
import { Sheet } from './sheet';
import { ITEMS } from './content/items';
import { itemArt } from './pixel/items';
import PixelView from './pixel/PixelView';
import { eventsOf } from './logic/detail';
import { useApp } from './state';
import { C } from './theme';
import { NAME_MAX } from './model';

const H = { fontSize: 22, fontWeight: '300' as const, color: C.ink };

// 図鑑：4列。拾ったものは絵と名前、まだのものは「？」と手がかり
export function ZukanSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { settings, creature } = useApp();
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text accessibilityRole="header" style={[H, { marginBottom: 4 }]}>
        図鑑
      </Text>
      <Text style={{ fontSize: 13, color: C.sub, marginBottom: 14 }}>{settings.name}が拾ってきたもの</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
        {ITEMS.map((it) => {
          const got = creature.items.includes(it.key);
          return (
            <View key={it.key} style={{ width: '25%', paddingHorizontal: 5, marginBottom: 10, alignItems: 'center' }} accessible accessibilityLabel={got ? it.name : `まだ見つけていない。手がかり：${it.hint}`}>
              <Card radius={16} style={{ width: '100%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }}>
                {got ? <PixelView make={() => itemArt(it.key)} width={72} height={72} cacheKey={`item-${it.key}`} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 22, color: C.future }}>？</Text>}
              </Card>
              <Text style={{ fontSize: 11.5, marginTop: 5, lineHeight: 15.5, textAlign: 'center', color: got ? C.ink : C.dim }}>{got ? it.name : it.hint}</Text>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}

// できごと：時刻と一文。生き物のセリフにはしない
export function EventsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { days, today } = useApp();
  const ev = eventsOf(days.slice(-3), today);
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text accessibilityRole="header" style={[H, { marginBottom: 12 }]}>
        できごと
      </Text>
      {ev.length ? (
        ev.map((e, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 11, borderTopWidth: 0.5, borderTopColor: C.line }} accessible accessibilityLabel={`${e.when}、${e.text}`}>
            <Text style={{ width: 86, color: C.sub, fontSize: 13, fontVariant: ['tabular-nums'] }}>{e.when}</Text>
            <Text style={{ flex: 1, fontSize: 14.5, lineHeight: 22, color: C.ink }}>{e.text}</Text>
          </View>
        ))
      ) : (
        <Text style={{ fontSize: 14, color: C.dim }}>まだできごとはありません</Text>
      )}
    </Sheet>
  );
}

// 名前を変える（10文字まで）
export function NameSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { settings, updateSettings } = useApp();
  return (
    <Sheet visible={visible} onClose={onClose}>
      {visible ? (
        <NameForm
          initial={settings.name}
          onDone={(v) => {
            if (v) updateSettings({ name: v });
            onClose();
          }}
        />
      ) : null}
    </Sheet>
  );
}

export function NameForm({ initial, onDone, button = 'この名前にする', title = '名前を変える' }: { initial: string; onDone: (v: string) => void; button?: string; title?: string }) {
  const [v, setV] = useState(initial);
  return (
    <View>
      <Text accessibilityRole="header" style={[H, { marginBottom: 12 }]}>
        {title}
      </Text>
      <TextInput
        value={v}
        onChangeText={setV}
        maxLength={NAME_MAX}
        placeholder="うっちゃん"
        placeholderTextColor={C.dim}
        accessibilityLabel="名前"
        returnKeyType="done"
        onSubmitEditing={() => onDone(v.trim().slice(0, NAME_MAX))}
        style={{ fontSize: 18, color: C.ink, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 }}
      />
      <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 8, marginHorizontal: 2, marginBottom: 14 }}>{NAME_MAX}文字まで。いつでも変えられます。</Text>
      <Pill title={button} onPress={() => onDone(v.trim().slice(0, NAME_MAX))} />
    </View>
  );
}
