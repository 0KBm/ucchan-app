import '../background'; // バックグラウンドの仕事は、画面より先に登録しておく
import { NativeTabs } from 'expo-router/native-tabs';
import { AppProvider } from '../state';
import { setupNotificationHandler } from '../notify';

setupNotificationHandler();

export default function Layout() {
  return (
    <AppProvider>
      <NativeTabs>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="wb_sunny" />
          <NativeTabs.Trigger.Label>今日</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="town">
          <NativeTabs.Trigger.Icon sf={{ default: 'building.2', selected: 'building.2.fill' }} md="location_city" />
          <NativeTabs.Trigger.Label>町</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </AppProvider>
  );
}
