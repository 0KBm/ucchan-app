// iOS らしい部品：SF Symbols のアイコン、設定アプリ風のリスト、チップ
import { type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import * as Haptics from 'expo-haptics';
import { type, useTheme } from './theme';

export const tap = () => {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
};
export const success = () => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};

// SF Symbol（iOS）と Material Symbol（Android・Web）
export function Sym({ ios, md, color, size = 20, weight }: { ios: SFSymbol; md: string; color: string; size?: number; weight?: 'regular' | 'medium' | 'semibold' | 'bold' }) {
  return (
    <SymbolView
      name={{ ios, android: md as never, web: md as never }}
      tintColor={color}
      size={size}
      weight={Platform.OS === 'ios' && weight ? weight : undefined}
      type="monochrome"
      fallback={<View style={{ width: size, height: size }} />}
    />
  );
}

// 設定アプリのような、色つきの角丸アイコン
export function IconTile({ ios, md, bg, size = 30 }: { ios: SFSymbol; md: string; bg: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.24, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Sym ios={ios} md={md} color="#FFFFFF" size={size * 0.6} weight="semibold" />
    </View>
  );
}

export function Group({ header, footer, children, style }: { header?: string; footer?: string; children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View style={[{ marginTop: 28 }, style]}>
      {header ? <Text style={[type.foot, { color: t.label2, marginLeft: 16, marginBottom: 7, textTransform: 'none' }]}>{header}</Text> : null}
      <View style={{ backgroundColor: t.cell, borderRadius: 12, overflow: 'hidden' }}>{children}</View>
      {footer ? <Text style={[type.foot, { color: t.label2, marginHorizontal: 16, marginTop: 7 }]}>{footer}</Text> : null}
    </View>
  );
}

export function Sep({ inset = 58 }: { inset?: number }) {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.sep, marginLeft: inset }} />;
}

export function Chip({ label, color, filled }: { label: string; color: string; filled?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: filled ? color : t.fill }}>
      <Text style={[type.sub, { color: filled ? '#fff' : t.label, fontWeight: '600' }]}>{label}</Text>
    </View>
  );
}

export function Button({ title, onPress, tint, filled }: { title: string; onPress: () => void; tint: string; filled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? tint : t.fill,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={[type.headline, { color: filled ? '#fff' : tint }]}>{title}</Text>
    </Pressable>
  );
}
