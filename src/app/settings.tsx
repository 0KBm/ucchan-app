// 設定（見本 15）：この子・お知らせ・音・データ・追加（買い切り）・注記・開発用
import { useState } from 'react';
import { Platform, Text } from 'react-native';
import { useApp } from '../state';
import { Eyebrow, Group, Row, Screen, Sec, Seg, Stepper, Switch, Title, tap, useToast } from '../components';
import { scheduleAll } from '../notify';
import { NameSheet } from '../sheets';
import { C, T } from '../theme';
import { NOTIF_MAX, NOTIF_MIN, NOTIF_STEP, type Settings } from '../model';

const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export default function SettingsScreen() {
  const { settings, updateSettings, forecast, weather, demo } = useApp();
  const toast = useToast();
  const [nameOpen, setNameOpen] = useState(false);
  const place = weather?.source === 'open-meteo' ? weather.place : '藤沢市';
  const set = (patch: Partial<Settings>) => updateSettings(patch);

  const shift = (delta: number) => {
    const cur = settings.hour * 60 + settings.minute;
    const m = Math.max(NOTIF_MIN, Math.min(NOTIF_MAX, cur + delta));
    const next = { ...settings, hour: Math.floor(m / 60), minute: m % 60 };
    set({ hour: next.hour, minute: next.minute });
    if (forecast && Platform.OS !== 'web') scheduleAll(forecast, next).catch(() => {});
  };

  return (
    <Screen>
      <Eyebrow>アプリの設定</Eyebrow>
      <Title>設定</Title>

      <Sec>この子</Sec>
      <Group>
        <Row
          label="名前"
          value={settings.name}
          onPress={() => {
            tap();
            setNameOpen(true);
          }}
        />
      </Group>

      <Sec>お知らせ</Sec>
      <Group>
        <Row
          label="朝の体調予報"
          right={<Stepper text={fmt(settings.hour * 60 + settings.minute)} onDown={() => shift(-NOTIF_STEP)} onUp={() => shift(NOTIF_STEP)} a11yDown="15分早く" a11yUp="15分遅く" />}
        />
        <Row label="水のお知らせ" right={<Switch label="水のお知らせ" value={settings.waterNotif} onValueChange={(v) => set({ waterNotif: v })} />} />
        <Row label="寝る前のお知らせ" right={<Switch label="寝る前のお知らせ" value={settings.bedNotif} onValueChange={(v) => set({ bedNotif: v })} />} />
      </Group>

      <Sec>音</Sec>
      <Group>
        <Row label="水の中の音" right={<Switch label="水の中の音" value={settings.ambient} onValueChange={(v) => set({ ambient: v })} />} />
      </Group>

      <Sec>データ</Sec>
      <Group>
        {demo ? (
          <Row
            label="ヘルスケア"
            value="つなぐ"
            onPress={() => {
              tap();
              toast('ヘルスケアは、Expo Go ではなく専用のアプリ（開発ビルド）でつなげます');
            }}
          />
        ) : (
          <Row label="ヘルスケア" value="つながっています" />
        )}
        <Row label="外出の検出（位置情報）" right={<Switch label="外出の検出" value={settings.outing} onValueChange={(v) => set({ outing: v })} />} />
        <Row label="天気の地域" value={place} />
      </Group>

      <Sec>追加（買い切り）</Sec>
      <Group>
        <Row
          label="音とプログラムを増やす"
          onPress={() => {
            tap();
            toast('たき火・虫の声などは、次の版で追加できるようになります');
          }}
        />
      </Group>

      {__DEV__ ? (
        <>
          <Sec>開発用（本番では出ません）</Sec>
          <Group>
            <Row
              label="時間帯"
              right={
                <Seg
                  items={[
                    { key: 'auto', label: '自動' },
                    { key: 'morning', label: '朝' },
                    { key: 'day', label: '昼' },
                    { key: 'evening', label: '夕' },
                    { key: 'night', label: '夜' },
                  ]}
                  value={settings.devTod}
                  onChange={(k) => set({ devTod: k })}
                />
              }
            />
            <Row label="体のデータ" value={demo ? 'デモデータ' : 'ヘルスケア'} />
            <Row
              label="初回の流れをもう一度"
              onPress={() => {
                tap();
                set({ onboarded: false });
              }}
            />
          </Group>
        </>
      ) : null}

      <Text style={[T.foot, { color: C.dim, marginTop: 8, marginHorizontal: 6 }]}>
        予報は目安です。医療機器ではありません。気になる変化が何日も続くときは、受診を考えてください。{'\n'}健康の数字はこのiPhoneの外に出ません。
      </Text>
      <NameSheet visible={nameOpen} onClose={() => setNameOpen(false)} />
    </Screen>
  );
}
