// 下から出るシート（見本の .sheet：ガラス、上の角丸28、つまみ、うしろは暗く、最大で画面の80%）
// タブバーより上に出すため Modal で出す。シートの中にもトーストを出せる。
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { Glass, ToastProvider } from './components';
import { C, R } from './theme';

const IN_MS = 380; // 見本 .38s cubic-bezier(.2,.8,.2,1)
const SCRIM_MS = 300;

export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const ins = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [anim] = useState(() => new Animated.Value(0));
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (!mounted) return;
    Animated.timing(anim, {
      toValue: visible ? 1 : 0,
      duration: reduce ? 0 : visible ? IN_MS : SCRIM_MS,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, mounted, anim, reduce]);

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <ToastProvider>
        <View style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.scrim, opacity: anim }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="閉じる" />
          </Animated.View>
          <Animated.View
            accessibilityViewIsModal
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              maxHeight: height * 0.8,
              transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [height * 0.85, 0] }) }],
            }}
          >
            <Glass radius={R.sheet} style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
              <ScrollView bounces={false} contentContainerStyle={{ paddingTop: 10, paddingHorizontal: 18, paddingBottom: ins.bottom + 24 }}>
                <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', alignSelf: 'center', marginBottom: 14 }} />
                {children}
              </ScrollView>
            </Glass>
          </Animated.View>
        </View>
      </ToastProvider>
    </Modal>
  );
}
