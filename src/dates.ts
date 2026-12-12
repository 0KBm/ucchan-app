// 端末のローカル時刻での日付文字列 'YYYY-MM-DD'
export const localDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

// 夜18時以降の記録は「翌朝」の分として数える（寝ている間のデータを朝の日付にまとめるため）
export const morningDate = (d: Date) => localDate(new Date(d.getTime() + 6 * 3600 * 1000));

export const jpDate = (d: Date) => `${d.getMonth() + 1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`;
