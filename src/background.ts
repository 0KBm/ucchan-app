// 数時間おきにバックグラウンドで予報を作り直し、朝の通知の中身を入れ替える。
// iOSが実行のタイミングを決めるので、毎朝必ず動くとは限らない。
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { buildForecast } from './collect';
import { healthExpected } from './health';
import { loadSettings } from './storage';
import { scheduleAll } from './notify';

export const TASK = 'taicho-forecast';

try {
  TaskManager.defineTask(TASK, async () => {
    try {
      const { forecast, demoHealth } = await buildForecast();
      // ヘルスケアが読めるはずなのに読めなかった（画面ロック中など）ときは、デモの予報で通知しない
      if (demoHealth && healthExpected()) return BackgroundTask.BackgroundTaskResult.Success;
      await scheduleAll(forecast, await loadSettings());
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
} catch {}

export async function registerBackground() {
  try {
    const st = await BackgroundTask.getStatusAsync();
    if (st !== BackgroundTask.BackgroundTaskStatus.Available) return false;
    if (!(await TaskManager.isTaskRegisteredAsync(TASK))) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 60 });
    return true;
  } catch {
    return false;
  }
}
