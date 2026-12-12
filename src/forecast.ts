// 体調予報のロジック（端末やライブラリに依存しない純粋な計算だけ）
// 診断ではなく、自分の「いつも」と比べた目安を出す。

export type DailyValue = { date: string; value: number }; // date は 'YYYY-MM-DD'（その朝の日付）

export type HealthSnapshot = {
  source: 'healthkit' | 'demo';
  hrv: DailyValue[]; // 心拍のゆらぎ SDNN（ms）の1日平均。古い順
  restingHR: DailyValue[]; // 安静時心拍（拍/分）
  sleepHours: DailyValue[]; // その朝までの睡眠時間（時間）
  wristTemp: DailyValue[]; // 寝ている間の手首の温度（℃）
  activeEnergy: DailyValue[]; // その日の活動エネルギー（kcal）
  steps?: DailyValue[]; // その日の歩数
  daylightMin?: DailyValue[]; // その日に日光を浴びた時間（分）
};

export type WeatherSnapshot = {
  source: 'open-meteo' | 'demo';
  place: string;
  pressureNowHpa: number; // 予報の現在の海面気圧
  pressureMinNext24hHpa: number; // これから24時間の最低気圧
  pressureMinTime: string; // 最低になる時刻 'HH:MM'
  tempMaxC: number;
  apparentMaxC: number; // 体感の最高気温
  humidityMeanPct: number;
  phonePressureHpa?: number | null; // iPhoneの気圧計（その場の気圧）
  pressure24?: number[]; // きょう0時〜24時の海面気圧（1時間ごと25個。くわしくのグラフ用）
};

export type Status = 'good' | 'fair' | 'caution' | 'info' | 'collecting';

export type Card = {
  key: 'autonomic' | 'dizzy' | 'water' | 'iron';
  title: string;
  status: Status;
  label: string; // 画面に出す短い判定
  detail: string; // 根拠の数字
  advice: string; // 今日できること
  note?: string; // 測っていないもの・限界
};

export type Forecast = {
  date: string;
  overall: Exclude<Status, 'info' | 'collecting'>;
  headline: string;
  reasons: string[];
  actions: string[];
  cards: Card[];
  waterTimes: string[]; // 'HH:MM'
  dataNote: string;
};

const MIN_DAYS = 7;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (!n) return NaN;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

// 中央値と「ばらつき」（MADを標準偏差の大きさにそろえたもの）
export const baseline = (xs: number[]) => {
  const m = median(xs);
  const mad = median(xs.map((x) => Math.abs(x - m))) * 1.4826;
  const spread = Math.max(mad, Math.abs(m) * 0.05, 1e-6);
  return { median: m, spread };
};

// 最新の値と、それより前の最大28日分の基準
const latestVsUsual = (series: DailyValue[], today: string) => {
  const last = series[series.length - 1];
  if (!last || last.date !== today) return null;
  const past = series.slice(0, -1).slice(-28).map((d) => d.value);
  if (past.length < MIN_DAYS) return { value: last.value, usual: null as null | ReturnType<typeof baseline>, have: past.length };
  return { value: last.value, usual: baseline(past), have: past.length };
};

const z = (v: number, b: { median: number; spread: number }) => (v - b.median) / b.spread;

const r0 = (x: number) => Math.round(x);
const r1 = (x: number) => Math.round(x * 10) / 10;

export const statusLabel: Record<Status, string> = {
  good: '良好',
  fair: 'ふつう',
  caution: '注意',
  info: 'お知らせ',
  collecting: '準備中',
};

const rank = (s: Status) => (s === 'caution' ? 2 : s === 'fair' ? 1 : 0);

// 水分リマインドの時刻（9:00〜20:00に均等）
export const spreadTimes = (n: number, startMin = 9 * 60, endMin = 20 * 60) => {
  if (n <= 1) return [fmt(startMin)];
  const step = (endMin - startMin) / (n - 1);
  return Array.from({ length: n }, (_, i) => fmt(Math.round((startMin + step * i) / 15) * 15));
};
const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export function makeForecast(h: HealthSnapshot, w: WeatherSnapshot, today: string): Forecast {
  const cards: Card[] = [];
  const reasons: string[] = [];
  const actions: string[] = [];

  // 1. 自律神経（回復度）
  const hrv = latestVsUsual(h.hrv, today);
  const rhr = latestVsUsual(h.restingHR, today);
  const temp = latestVsUsual(h.wristTemp, today);
  const tempDelta = temp && temp.usual ? temp.value - temp.usual.median : null;
  let autoStatus: Status = 'collecting';
  let zH = 0;
  let zR = 0;
  if (hrv?.usual && rhr?.usual) {
    zH = z(hrv.value, hrv.usual);
    zR = z(rhr.value, rhr.usual);
    autoStatus = zH <= -1.5 || zR >= 1.5 ? 'caution' : zH <= -0.75 || zR >= 0.75 ? 'fair' : 'good';
    if (tempDelta !== null && tempDelta >= 0.5 && autoStatus === 'good') autoStatus = 'fair';
    const parts = [
      `心拍のゆらぎ ${r0(hrv.value)}ms（いつも ${r0(hrv.usual.median)}ms）`,
      `安静時心拍 ${r0(rhr.value)}拍/分（いつも ${r0(rhr.usual.median)}）`,
    ];
    if (tempDelta !== null) parts.push(`寝ている間の手首の温度 ${tempDelta >= 0 ? '+' : ''}${r1(tempDelta)}℃`);
    cards.push({
      key: 'autonomic',
      title: '自律神経（回復度）',
      status: autoStatus,
      label: autoStatus === 'caution' ? '回復が追いついていない' : autoStatus === 'fair' ? 'やや疲れ気味' : 'いつも通り',
      detail: parts.join('・'),
      advice:
        autoStatus === 'caution'
          ? '予定を詰めすぎず、昼に5分だけ目を閉じる時間をつくる'
          : autoStatus === 'fair'
            ? '朝の光を浴びて、夜はいつもより少し早めに休む'
            : 'いつも通りでOK',
      note: '心拍のゆらぎ（HRV）は、自律神経の働きのおおまかな目安です。',
    });
    if (autoStatus !== 'good') reasons.push(autoStatus === 'caution' ? '回復度がいつもより低い' : '回復度がやや低め');
    if (tempDelta !== null && tempDelta >= 0.5) reasons.push('手首の温度がいつもより高め');
    if (autoStatus === 'caution') actions.push('予定を詰めすぎない');
  } else {
    const have = Math.min(hrv?.have ?? 0, rhr?.have ?? 0);
    cards.push({
      key: 'autonomic',
      title: '自律神経（回復度）',
      status: 'collecting',
      label: 'データを集めています',
      detail: hrv && rhr ? `「いつも」を知るのにあと${Math.max(0, MIN_DAYS - have)}日分ほど必要です` : 'けさの心拍のゆらぎがまだ届いていません（Apple Watchを着けて寝ると記録されます）',
      advice: 'Apple Watchを着けて寝る',
    });
  }

  // 2. 立ちくらみ（低血圧ぎみの日）
  const drop = w.pressureNowHpa - w.pressureMinNext24hHpa;
  const sleep = latestVsUsual(h.sleepHours, today);
  let pts = 0;
  const why: string[] = [];
  if (drop >= 6) {
    pts += 2;
    why.push(`${w.pressureMinTime}ごろにかけて気圧が${r0(drop)}hPa下がる`);
  } else if (drop >= 3) {
    pts += 1;
    why.push(`気圧がゆるやかに下がる（-${r0(drop)}hPa）`);
  }
  if (sleep && (sleep.value < 6 || (sleep.usual && sleep.value < sleep.usual.median - 1.5))) {
    pts += 1;
    why.push(`睡眠が${r1(sleep.value)}時間と短め`);
  }
  if (autoStatus === 'caution') {
    pts += 1;
    why.push('回復度が低い');
  }
  if (w.apparentMaxC >= 30) {
    pts += 1;
    why.push(`体感${r0(w.apparentMaxC)}℃の暑さ`);
  }
  const dizzy: Status = pts >= 3 ? 'caution' : pts === 2 ? 'fair' : 'good';
  cards.push({
    key: 'dizzy',
    title: '立ちくらみ',
    status: dizzy,
    label: dizzy === 'caution' ? '起きやすい日' : dizzy === 'fair' ? 'やや起きやすい' : '起きにくい日',
    detail: why.length ? why.join('・') : `気圧の変化は小さめ（${r0(w.pressureNowHpa)}hPa）`,
    advice:
      dizzy === 'good'
        ? 'いつも通りでOK'
        : '起き上がる・立ち上がるときはゆっくり。座って一呼吸おいてから立つ',
    note: '血圧そのものは測っていません。気圧・睡眠・回復度からの目安です。',
  });
  if (dizzy !== 'good') {
    for (const x of why) if (x.includes('気圧')) reasons.push(x);
    actions.push('立ち上がるときはゆっくり');
  }

  // 3. 水分
  let n = 4;
  const wwhy: string[] = [];
  if (w.apparentMaxC >= 25) {
    n += 1;
    wwhy.push(`体感${r0(w.apparentMaxC)}℃`);
  }
  if (w.apparentMaxC >= 30) n += 1;
  if (w.humidityMeanPct < 35) {
    n += 1;
    wwhy.push(`空気が乾燥（湿度${r0(w.humidityMeanPct)}%）`);
  }
  const yAct = h.activeEnergy.length >= 2 ? h.activeEnergy[h.activeEnergy.length - 2] : null;
  const actPast = h.activeEnergy.slice(0, -2).slice(-28).map((d) => d.value);
  if (yAct && actPast.length >= MIN_DAYS && yAct.value >= median(actPast) * 1.3) {
    n += 1;
    wwhy.push(`きのうはよく動いた（${r0(yAct.value)}kcal）`);
  }
  if (rhr?.usual && zR >= 1) {
    n += 1;
    wwhy.push('安静時心拍が高め');
  }
  n = Math.min(n, 9);
  const water: Status = n >= 7 ? 'caution' : n >= 5 ? 'fair' : 'good';
  const waterTimes = spreadTimes(n);
  cards.push({
    key: 'water',
    title: '水分',
    status: water,
    label: `今日は${n}回お知らせ`,
    detail: wwhy.length ? wwhy.join('・') : `最高気温${r0(w.tempMaxC)}℃・湿度${r0(w.humidityMeanPct)}%`,
    advice: `${waterTimes[0]}〜${waterTimes[waterTimes.length - 1]}に、コップ1杯ずつ`,
    note: '体の水分量は測っていません。天気と活動量から回数を決めています。',
  });
  if (water !== 'good') actions.push('水をこまめに');

  // 4. 鉄分（測れない。長期の変化だけ見る）
  const rhrAll = h.restingHR.map((d) => d.value);
  let ironStatus: Status = 'info';
  let ironDetail = 'アプリでは測れません。';
  if (rhrAll.length >= 21) {
    const recent = median(rhrAll.slice(-7));
    const before = median(rhrAll.slice(-35, -14));
    const up = recent - before;
    if (up >= 3 && !(tempDelta !== null && tempDelta >= 0.3)) {
      ironStatus = 'fair';
      ironDetail = `安静時心拍がこの2〜3週間で${r0(up)}拍/分高くなっています。理由はいろいろありますが、だるさや息切れが続くなら相談の目安に。`;
    } else {
      ironDetail = `安静時心拍の長い変化に大きな動きはありません（直近 ${r0(recent)}拍/分）。`;
    }
  }
  cards.push({
    key: 'iron',
    title: '鉄分',
    status: ironStatus,
    label: ironStatus === 'fair' ? '検査を考える目安' : '測れないので検査で',
    detail: ironDetail,
    advice: '健診や受診のとき、ヘモグロビンだけでなく「フェリチンも測ってください」と頼む',
    note: '鉄が足りないかどうかは血液検査でしか分かりません。',
  });

  const scored = cards.filter((c) => c.status !== 'info' && c.status !== 'collecting');
  const worst = scored.reduce((a, c) => Math.max(a, rank(c.status)), 0);
  const overall = worst === 2 ? 'caution' : worst === 1 ? 'fair' : 'good';
  const headline = overall === 'caution' ? '今日は無理をしない日' : overall === 'fair' ? '少し気をつけたい日' : 'いつも通りの日';
  if (!actions.length) actions.push('いつも通りでOK');

  return {
    date: today,
    overall,
    headline,
    reasons: [...new Set(reasons)].slice(0, 3),
    actions: [...new Set(actions)].slice(0, 3),
    cards,
    waterTimes,
    dataNote: `体のデータ：${h.source === 'healthkit' ? 'Apple Watch（ヘルスケア）' : 'デモデータ'}／天気：${w.source === 'open-meteo' ? `Open-Meteo（${w.place}）` : 'デモデータ'}${w.phonePressureHpa ? `／iPhoneの気圧計 ${r0(w.phonePressureHpa)}hPa` : ''}`,
  };
}

// 通知の本文（1行）
export const notificationText = (f: Forecast) => {
  const why = f.reasons.length ? f.reasons.slice(0, 2).join('、') + '。' : '';
  return { title: `体調予報：${f.headline}`, body: `${why}${f.actions.join('、')}。` };
};
