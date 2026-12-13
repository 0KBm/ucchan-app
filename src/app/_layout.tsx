import '../background'; // バックグラウンドの仕事は、画面より先に登録しておく
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { AppProvider } from '../state';
import { ToastProvider } from '../components';
import { Onboarding } from '../onboarding';
import { setupNotificationHandler } from '../notify';
import { C } from '../theme';

setupNotificationHandler();

// タブは4つ：いきもの／リラックス／くわしく／設定。アイコンは iPhone 標準の SF Symbols（12/12 オーナー決定）
export default function Layout() {
  return (
    <AppProvider>
      <ToastProvider>
        <StatusBar style="light" />
        <NativeTabs
          tintColor="#ffffff"
          iconColor={{ default: C.text3, selected: '#ffffff' }}
          labelStyle={{ default: { color: C.text3, fontWeight: '600' }, selected: { color: '#ffffff', fontWeight: '600' } }}
          backgroundColor={C.bgBottom}
          blurEffect="systemUltraThinMaterialDark"
        >
          <NativeTabs.Trigger name="index" contentStyle={{ backgroundColor: C.tank }}>
            <NativeTabs.Trigger.Icon sf={{ default: 'lizard', selected: 'lizard.fill' }} md="pets" />
            <NativeTabs.Trigger.Label>いきもの</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="relax" contentStyle={{ backgroundColor: C.bgBottom }}>
            <NativeTabs.Trigger.Icon sf="figure.arms.open" md="self_improvement" />
            <NativeTabs.Trigger.Label>リラックス</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="detail" contentStyle={{ backgroundColor: C.bgBottom }}>
            <NativeTabs.Trigger.Icon sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }} md="bar_chart" />
            <NativeTabs.Trigger.Label>くわしく</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="settings" contentStyle={{ backgroundColor: C.bgBottom }}>
            <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
            <NativeTabs.Trigger.Label>設定</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        </NativeTabs>
        <Onboarding />
      </ToastProvider>
    </AppProvider>
  );
}
