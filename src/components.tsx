// 画面の部品：背景、ガラス、カード、見出し、設定の行、ボタン、トースト、触ったときの振動
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Switch as RNSwitch, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, GLASS, R, SPACE, T } from './theme';

// ---- 触ったときの振動 ----
export const tap = () => {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
};
export const success = () => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};
export const soft = () => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
};

// ---- 背景（#16202b → 60% で #0b1117） ----
export function Background() {
  return <LinearGradient colors={[C.bgTop, C.bgBottom]} locations={[0, 0.6]} style={StyleSheet.absoluteFill} />;
}

// 上の余白：セーフエリア（最低14）＋6
export const useTopPad = () => {
  const ins = useSafeAreaInsets();
  return Math.max(ins.top, SPACE.topMin) + SPACE.topExtra;
};

// ---- スクロールする画面（リラックス・くわしく・設定） ----
export function Screen({ children }: { children: ReactNode }) {
  const top = useTopPad();
  return (
    <View style={{ flex: 1, backgroundColor: C.bgBottom }}>
      <Background />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: SPACE.side, paddingBottom: SPACE.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <Text style={[T.eyebrow, { color: C.sub, marginHorizontal: 2 }]}>{children}</Text>;
}
export function Title({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={[T.title, { color: C.ink, marginTop: 2, marginHorizontal: 2 }]}>
      {children}
    </Text>
  );
}
// 区切りの見出し（13pt・太め・薄い色）
// 見本の CSS では大見出しの下の余白（4）と、この上の余白（20）が重なって 20 になる。
export function Sec({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={[T.sec, { color: C.dim, marginTop: 20, marginHorizontal: 4, marginBottom: 8 }]}>
      {children}
    </Text>
  );
}

// ---- カード（rgba(255,255,255,.055)、角丸22、内側に0.5ptの線） ----
export function Card({ children, style, radius = R.card }: { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  return <View style={[{ backgroundColor: C.card, borderRadius: radius, borderWidth: 0.5, borderColor: C.cardEdge, overflow: 'hidden' }, style]}>{children}</View>;
}

// ---- ガラス（ぼかし＋色の層＋0.5ptの白い縁） ----
export function Glass({ children, style, radius = R.card }: { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <BlurView intensity={GLASS.intensity} tint={GLASS.tint} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: C.glass }]} />
      {children}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 0.5, borderColor: C.glassEdge }]} />
    </View>
  );
}

// ---- 白いボタン ----
export function Pill({ title, onPress, height = 46, style, small }: { title: string; onPress: () => void; height?: number; style?: StyleProp<ViewStyle>; small?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        { height, borderRadius: height / 2, backgroundColor: C.btn, alignItems: 'center', justifyContent: 'center', paddingHorizontal: small ? 13 : 18, opacity: pressed ? 0.75 : 1 },
        style,
      ]}
    >
      <Text style={[T.button, { color: C.btnInk, fontSize: small ? 13.5 : height >= 46 ? 16 : 15 }]}>{title}</Text>
    </Pressable>
  );
}

// ---- 設定のまとまりと行 ----
export function Group({ children }: { children: ReactNode }) {
  return (
    <Card radius={R.list}>
      {Array.isArray(children)
        ? children.filter(Boolean).map((c, i) => (
            <View key={i}>
              {i > 0 ? <View style={{ height: 0.5, backgroundColor: C.line, marginLeft: 16 }} /> : null}
              {c}
            </View>
          ))
        : children}
    </Card>
  );
}

export function Row({ label, value, right, onPress, a11y }: { label: string; value?: string; right?: ReactNode; onPress?: () => void; a11y?: string }) {
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8, paddingHorizontal: 16 }}>
      <Text style={[T.row, { color: C.ink, flexShrink: 1 }]}>{label}</Text>
      <View style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {value !== undefined ? <Text style={[T.rowValue, { color: C.sub }]}>{value}</Text> : null}
        {right}
        {onPress ? <Text style={[T.rowValue, { color: C.sub }]}>›</Text> : null}
      </View>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : undefined })}>
      {body}
    </Pressable>
  );
}

export function Switch({ value, onValueChange, label }: { value: boolean; onValueChange: (v: boolean) => void; label: string }) {
  return (
    <RNSwitch
      accessibilityLabel={label}
      value={value}
      onValueChange={(v) => {
        tap();
        onValueChange(v);
      }}
      trackColor={{ true: C.switchOn, false: C.switchOff }}
      ios_backgroundColor={C.switchOff}
      thumbColor="#ffffff"
    />
  );
}

// 区切りボタン（例：時間帯 自動・朝・昼・夕・夜）
export function Seg<K extends string>({ items, value, onChange, style, big }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void; style?: StyleProp<ViewStyle>; big?: boolean }) {
  return (
    <View style={[{ flexDirection: 'row', backgroundColor: C.seg, borderRadius: 10, padding: 2, gap: 2 }, style]}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable
            key={it.key}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tap();
              onChange(it.key);
            }}
            style={{ flex: big ? 1 : undefined, paddingVertical: big ? 8 : 5, paddingHorizontal: 9, borderRadius: 8, backgroundColor: on ? C.segOn : undefined, alignItems: 'center' }}
          >
            <Text style={{ fontSize: big ? 14 : 13, fontWeight: '600', color: on ? '#ffffff' : C.text3 }}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// − 7:30 ＋
export function Stepper({ text, onDown, onUp, a11yDown, a11yUp }: { text: string; onDown: () => void; onUp: () => void; a11yDown: string; a11yUp: string }) {
  const btn = (label: string, a11y: string, f: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => {
        tap();
        f();
      }}
      style={({ pressed }) => ({ width: 30, height: 30, borderRadius: 15, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={{ fontSize: 18, color: C.ink, lineHeight: 22 }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {btn('−', a11yDown, onDown)}
      <Text style={{ width: 46, textAlign: 'center', color: C.ink, fontSize: 15, fontVariant: ['tabular-nums'] }}>{text}</Text>
      {btn('＋', a11yUp, onUp)}
    </View>
  );
}

// ---- トースト（下に一行、2.4秒） ----
const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ins = useSafeAreaInsets();
  const show = useCallback(
    (m: string) => {
      setMsg(m);
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(anim, { toValue: 1, duration: 300, useNativeDriver: Platform.OS !== 'web' }).start();
      timer.current = setTimeout(() => Animated.timing(anim, { toValue: 0, duration: 300, useNativeDriver: Platform.OS !== 'web' }).start(), 2400);
    },
    [anim],
  );
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const value = useMemo(() => show, [show]);
  return (
    <ToastCtx.Provider value={value}>
      <View style={{ flex: 1 }}>
      {children}
      <Animated.View
        pointerEvents="none"
        accessibilityLiveRegion="polite"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: ins.bottom + 96,
          alignItems: 'center',
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        }}
      >
        {msg ? (
          <Glass radius={R.toast} style={{ paddingVertical: 10, paddingHorizontal: 16 }}>
            <Text style={[T.toast, { color: C.ink }]}>{msg}</Text>
          </Glass>
        ) : null}
      </Animated.View>
      </View>
    </ToastCtx.Provider>
  );
}
