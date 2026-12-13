// 初回の流れ（SPEC 3.6）：ようこそ → 名前 → ヘルスケア → 通知と朝の時刻 → 位置情報。
// 許可しなくても使える（デモデータか、わかる範囲で動く）。許可はここでだけ聞く。
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { Background, Pill, Stepper, success, tap } from './components';
import { NameForm } from './sheets';
import { readHealth } from './health';
import { useApp } from './state';
import { PRESETS } from './pixel/tank';
import PixelView from './pixel/PixelView';
import { C } from './theme';
import { NOTIF_MAX, NOTIF_MIN, NOTIF_STEP } from './model';

const STEPS = 5;
const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const welcomeArt = () => PRESETS.small('morning', { creature: { mode: 'peek', cx: 57, y: 69, w: 24, h: 11 } });

export function Onboarding() {
  const { ready, settings } = useApp();
  return (
    <Modal visible={ready && !settings.onboarded} animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      {ready && !settings.onboarded ? <Flow /> : null}
    </Modal>
  );
}

function Flow() {
  const { settings, updateSettings, refresh, askNotifications, demo } = useApp();
  const ins = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [healthNote, setHealthNote] = useState('');
  const next = () => {
    tap();
    setStep((s) => s + 1);
  };
  const finish = () => {
    success();
    updateSettings({ onboarded: true });
    refresh();
  };
  const shift = (d: number) => {
    const cur = settings.hour * 60 + settings.minute;
    const m = Math.max(NOTIF_MIN, Math.min(NOTIF_MAX, cur + d));
    updateSettings({ hour: Math.floor(m / 60), minute: m % 60 });
  };

  const later = (f: () => void, label = 'あとで') => (
    <Pressable accessibilityRole="button" onPress={f} style={{ alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 20, marginTop: 6 }}>
      <Text style={{ fontSize: 15, fontWeight: '600', color: C.sub }}>{label}</Text>
    </Pressable>
  );

  let body: React.ReactNode;
  if (step === 0)
    body = (
      <>
        <View style={{ alignSelf: 'center', width: 220, height: 220, borderRadius: 28, overflow: 'hidden', marginBottom: 28 }}>
          <PixelView make={welcomeArt} width={220} height={220} cacheKey="welcome" />
        </View>
        <Title>ようこそ</Title>
        <Body>この水槽に、オオサンショウウオの子どもが住んでいます。{'\n'}あなたの眠りと、歩いた道と、浴びた光で、ゆっくり育ちます。</Body>
        <Pill title="はじめる" onPress={next} style={{ marginTop: 32 }} />
      </>
    );
  else if (step === 1)
    body = (
      <NameForm
        title="名前をつけてください"
        button="この名前にする"
        initial=""
        onDone={(v) => {
          updateSettings({ name: v || 'うっちゃん' });
          next();
        }}
      />
    );
  else if (step === 2)
    body = (
      <>
        <Title>ヘルスケアとつなぐ</Title>
        <Body>Apple Watch の記録から、毎朝の体調予報をつくります。</Body>
        <Box>
          読むもの：睡眠・心拍のゆらぎ・安静時心拍・手首の温度・歩数・活動量・日光を浴びた時間{'\n\n'}健康の数字はこのiPhoneの外に出しません。ヘルスケアに書き込むこともしません。
        </Box>
        {healthNote ? <Text style={{ fontSize: 13, color: C.amber, marginTop: 12, lineHeight: 20 }}>{healthNote}</Text> : null}
        <Pill
          title={healthNote ? '次へ' : 'つなぐ'}
          onPress={async () => {
            if (healthNote) return next();
            tap();
            const h = await readHealth().catch(() => null);
            if (!h && demo) setHealthNote('Expo Go ではヘルスケアを使えないので、見本のデータで動きます。専用のアプリ（開発ビルド）にすると、本物のデータになります。');
            else next();
          }}
          style={{ marginTop: 28 }}
        />
        {healthNote ? null : later(next)}
      </>
    );
  else if (step === 3)
    body = (
      <>
        <Title>朝の体調予報</Title>
        <Body>毎朝、この時刻に体調予報をお知らせします。水を飲む時間も、お知らせでそっと伝えます。</Body>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, backgroundColor: C.card, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 16 }}>
          <Text style={{ fontSize: 16, color: C.ink }}>お知らせの時刻</Text>
          <Stepper text={fmt(settings.hour * 60 + settings.minute)} onDown={() => shift(-NOTIF_STEP)} onUp={() => shift(NOTIF_STEP)} a11yDown="15分早く" a11yUp="15分遅く" />
        </View>
        <Pill
          title="通知を許可する"
          onPress={async () => {
            tap();
            if (Platform.OS !== 'web') await askNotifications().catch(() => false);
            next();
          }}
          style={{ marginTop: 28 }}
        />
        {later(next)}
      </>
    );
  else
    body = (
      <>
        <Title>天気の地域</Title>
        <Body>その場所の天気（気圧・気温・湿度）を予報に使います。使わないときは藤沢市の天気になります。</Body>
        <Box>外出の検出（外の光を浴びた時間を数える）は、あとから設定でオンにできます。</Box>
        <Pill
          title="位置情報を使う"
          onPress={async () => {
            tap();
            await Location.requestForegroundPermissionsAsync().catch(() => null);
            finish();
          }}
          style={{ marginTop: 28 }}
        />
        {later(finish, '使わない')}
      </>
    );

  return (
    <View style={{ flex: 1, backgroundColor: C.bgBottom }}>
      <Background />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: ins.top + 40, paddingBottom: ins.bottom + 32, paddingHorizontal: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 28 }} accessibilityLabel={`${STEPS}つのうち${step + 1}つめ`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={{ width: i === step ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i <= step ? C.ink : 'rgba(255,255,255,0.2)' }} />
          ))}
        </View>
        {body}
      </ScrollView>
    </View>
  );
}

function Title({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: '300', color: C.ink, textAlign: 'left', lineHeight: 34 }}>
      {children}
    </Text>
  );
}
function Body({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontSize: 15, lineHeight: 25, color: C.text2, marginTop: 12 }}>{children}</Text>;
}
function Box({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 16, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)', paddingVertical: 12, paddingHorizontal: 14 }}>
      <Text style={{ fontSize: 13.5, lineHeight: 21, color: C.text4 }}>{children}</Text>
    </View>
  );
}
