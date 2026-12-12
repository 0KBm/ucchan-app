// リラックスの中身（見本 docs/prototype/src/app.js の ACTS・MUSIC をそのまま写したもの）
import type { ActKey, MusicKey, Tod } from '../model';

// 段階：[言葉, 秒, 輪の大きさ 0〜1, 変わる速さ（秒。省略時は段階の秒）, 補助（右/左 または 'count'）]
export type Phase = [word: string, sec: number, to: number, ramp?: number, extra?: [string, string] | 'count'];

export type Act = {
  key: ActKey;
  name: string;
  sub: string; // ひとこと
  mins?: number[]; // 選べる分
  def?: number; // 既定の分
  fixed?: string; // 固定の長さ（例：'約1分'）
  sleep: boolean; // セッション中の生き物の目（true=眠そう）
  how: string; // やり方（{N} は生き物の名前）
  paper: string; // 研究メモ
  cite: string; // 出典
  loop?: Phase[]; // くり返す段階
  seq?: Phase[]; // 一度だけの段階（固定の長さのもの）
  thumb: { tod: Tod; sleep?: boolean; open?: boolean }; // 一覧の小さな水槽の絵
};

export const ACTS: Record<ActKey, Act> = {
  slow: {
    key: 'slow',
    name: 'ゆっくり呼吸',
    sub: '1分に6回。すう4秒・はく6秒',
    mins: [3, 5, 10],
    def: 5,
    sleep: true,
    how: '鼻から4秒でゆっくりすって、6秒かけてはきます。輪っかと{N}のふくらみに合わせるだけで大丈夫。',
    paper: '223本の研究をまとめた分析で、ゆっくり呼吸をしている間もその後も、副交感神経のはたらきを表す心拍変動が上がっていました。',
    cite: 'Laborde et al., 2022, Neuroscience & Biobehavioral Reviews',
    loop: [
      ['すって', 4, 1],
      ['はいて', 6, 0],
    ],
    thumb: { tod: 'night', sleep: true },
  },
  sigh: {
    key: 'sigh',
    name: 'ため息呼吸',
    sub: '2回すって、長くはく',
    mins: [1, 3, 5],
    def: 5,
    sleep: true,
    how: '鼻から大きくすって、もう一度少しだけすい足します。そのあと口からゆっくり、長くはききります。',
    paper: '毎日5分の比較実験で、マインドフルネス瞑想よりも気分が上がり、ふだんの呼吸数も下がりました。',
    cite: 'Balban et al., 2023, Cell Reports Medicine',
    loop: [
      ['すって', 2.5, 0.78],
      ['もう少し すって', 1.2, 1],
      ['ゆっくり はいて', 6.5, 0],
    ],
    thumb: { tod: 'evening', sleep: true },
  },
  stand: {
    key: 'stand',
    name: '立つ前の準備',
    sub: '座ったまま、ひざを交互に上げる',
    fixed: '約1分',
    sleep: false,
    how: '立つ前に30秒、座ったままひざを交互に上げます。立ったら足を交差して、お尻と太ももに30秒ぎゅっと力を入れます。',
    paper: '立ちくらみがよく起きる人の実験で、立つ前に30秒ひざを上げても、立った後に足を交差して力を入れても、立ったときの血圧の下がり方と症状が小さくなりました。',
    cite: 'Sheikh et al., 2022, Heart Rhythm',
    seq: [
      ['ひざを交互に上げる', 30, 0.85, 1, ['右', '左']],
      ['ゆっくり立ちます', 4, 0.5, 2],
      ['足を交差して ぎゅっ', 30, 1, 1.5, 'count'],
      ['ゆるめて おしまい', 3, 0, 2],
    ],
    thumb: { tod: 'morning', open: true },
  },
  pmr: {
    key: 'pmr',
    name: '力をぬく練習',
    sub: 'ぎゅっと力を入れて、ふっとぬく',
    mins: [3, 5],
    def: 3,
    sleep: true,
    how: '体の場所ごとに5秒ぎゅっと力を入れて、10秒かけてゆるめます。手 → 肩 → 顔 → お腹 → 足の順に。',
    paper: '心拍や血圧が下がったという報告はありますが、心拍変動が長く上がるかどうかはまだはっきりしていません。',
    cite: 'Groß & Kohlmann, 2021, IJERPH ほか',
    loop: [
      ['両手を ぎゅっ', 5, 1, 1.2],
      ['ふっと ゆるめる', 10, 0],
      ['肩を すくめて ぎゅっ', 5, 1, 1.2],
      ['すとんと 落とす', 10, 0],
      ['顔を くしゃっ', 5, 1, 1.2],
      ['ふわっと ゆるめる', 10, 0],
      ['お腹に 力', 5, 1, 1.2],
      ['ふっと ぬく', 10, 0],
      ['足先を のばして ぎゅっ', 5, 1, 1.2],
      ['だらんと ゆるめる', 10, 0],
    ],
    thumb: { tod: 'day', sleep: true },
  },
  neck: {
    key: 'neck',
    name: '首と肩のストレッチ',
    sub: '座ったままできる',
    mins: [2, 3],
    def: 2,
    sleep: false,
    how: '息は止めずに、気持ちいいところで止めます。痛いときはそこでやめてください。',
    paper: '体のかたい人の小さな研究で、ストレッチ中は心拍変動が一時的に下がり、終わったあとの休憩で上がりました。',
    cite: 'Farinatti et al., 2011, J Strength Cond Res',
    loop: [
      ['首を右にたおす', 15, 1, 3],
      ['まんなかに もどす', 3, 0.4, 2],
      ['首を左にたおす', 15, 1, 3],
      ['まんなかに もどす', 3, 0.4, 2],
      ['肩をうしろに回す', 12, 0.8, 2],
      ['肩を すとんと落とす', 6, 0, 3],
    ],
    thumb: { tod: 'morning' },
  },
};

export const ACT_ORDER: ActKey[] = ['slow', 'sigh', 'stand', 'pmr', 'neck'];

// 音楽：[キー, 名前, 買い切りで追加するもの]
export const MUSIC: { key: MusicKey; name: string; paid: boolean }[] = [
  { key: 'water', name: '水の中', paid: false },
  { key: 'river', name: '川のせせらぎ', paid: false },
  { key: 'rain', name: '雨', paid: false },
  { key: 'none', name: '音なし', paid: false },
  { key: 'fire', name: 'たき火', paid: true },
  { key: 'bugs', name: '虫の声', paid: true },
];

export const NATURE_NOTE = '自然の音を聞くと、ストレスのあとの回復が早まったという研究があります（Alvarsson et al., 2010 ほか）。';

// 一覧の右に出す時間
export const actTime = (a: Act) => a.fixed ?? `${a.def}分`;
