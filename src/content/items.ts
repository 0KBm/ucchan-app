// 拾いもの（図鑑）。見本 app.js の ITEMS と、アイデア帳6章から。
export type Item = { key: string; name: string; hint: string };

export const ITEMS: Item[] = [
  { key: 'pebble', name: 'すべすべの小石', hint: 'よく眠れた夜に、遠くの浅瀬で' },
  { key: 'leaf', name: '赤い木の葉', hint: '秋に、外の光をたっぷり浴びた日' },
  { key: 'crab', name: 'サワガニのぬけがら', hint: '雨の日に5000歩' },
  { key: 'dawn', name: '朝焼けの石', hint: '日の出前に起きる' },
  { key: 'feather', name: '夢見の羽', hint: '7日続けて7時間ねる' },
  { key: 'weed', name: '水草のかけら', hint: '水を6回飲んだ日' },
  { key: 'skin', name: '古い皮', hint: 'レベルが上がった日' },
  { key: 'scale', name: 'ぬしのうろこ', hint: 'ずっと先のおたのしみ' },
];

export const itemByKey = (k: string) => ITEMS.find((i) => i.key === k);
