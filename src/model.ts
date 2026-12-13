// アプリ全体で使うデータの形（画面やライブラリに依存しない）

// ---- 時間帯 ----
export type Tod = 'morning' | 'day' | 'evening' | 'night';
export const TODS: Tod[] = ['morning', 'day', 'evening', 'night'];

// ---- 生き物 ----
export type Stage = 'larva' | 'juvenile' | 'adult' | 'nushi';

// 昼の居場所：巣穴の中（見えない）／入り口で休む（顔が見える）。夜は川底を歩く。
export type DayPlace = 'hidden' | 'out';

export type Creature = {
  xp: number; // 経験値。からだから入り、減らない
  bornOn: string; // 'YYYY-MM-DD'
  items: string[]; // 図鑑にしまった拾いもの（ITEMS のキー）
  pendingFind: string | null; // けさ届いた拾いもの（まだしまっていない）
  pendingLine?: string; // そのときの一文（例：'よく眠れたので、遠くの浅瀬まで。'）
  seenItems?: number; // 図鑑を最後に開いたときの数（バッジは「新しくしまった数」）
};

// ---- 1日の記録 ----
export type WaterFrom = 'app' | 'widget';
export type WaterLog = { at: string; from: WaterFrom }; // at は 'H:MM'

export type ActKey = 'slow' | 'sigh' | 'stand' | 'pmr' | 'neck';
export type MusicKey = 'water' | 'river' | 'rain' | 'none' | 'fire' | 'bugs';
export type RelaxLog = { act: ActKey; music: MusicKey; from: string; to: string; min: number };

export type OutingLog = { from: string; to: string; min: number };

export type Cond = -1 | 0 | 1; // その日の体調：よくない／ふつう／いい
export type Care = 0 | 1 | 2; // やったこと：なし／すこし／たくさん

export type DayRecord = {
  date: string; // 'YYYY-MM-DD'
  water: WaterLog[];
  relax: RelaxLog[];
  outings: OutingLog[];
  sleepH?: number; // その朝までの睡眠時間
  sleepFrom?: string; // 'H:MM'
  sleepTo?: string;
  daylightMin?: number; // 外の光を浴びた分
  steps?: number;
  cond?: Cond; // その日の体調（1日の締めで決める）
  condWhy?: string; // 体調の理由の短い言葉（例：'睡眠 6時間20分'）
  opened?: boolean; // アプリを開いた日（開かなかった日は苔が少しつく）
  demo?: boolean; // デモデータで作った日
};

export const emptyDay = (date: string): DayRecord => ({ date, water: [], relax: [], outings: [] });

// ---- 設定 ----
export type Settings = {
  name: string; // 生き物の名前（10文字まで）
  hour: number; // 朝の体調予報の時刻
  minute: number;
  waterNotif: boolean;
  bedNotif: boolean;
  ambient: boolean; // 水の中の音
  outing: boolean; // 外出の検出（位置情報）
  music: MusicKey; // 最後に選んだ音楽
  devTod: 'auto' | Tod; // 開発用：時間帯の切り替え
  onboarded: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  name: 'うっちゃん',
  hour: 7,
  minute: 30,
  waterNotif: true,
  bedNotif: true,
  ambient: true,
  outing: false,
  music: 'water',
  devTod: 'auto',
  onboarded: false,
};

export const NAME_MAX = 10;
export const WATER_GOAL = 6; // 1日の水の目標（回）
// 朝の予報の時刻の範囲（分）と刻み
export const NOTIF_MIN = 5 * 60;
export const NOTIF_MAX = 11 * 60;
export const NOTIF_STEP = 15;
