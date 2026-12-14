# CLAUDE.md — 体調予報 × オオサンショウウオ（仮名「うっちゃん」）

このリポジトリは、Apple Watch と天気から毎朝の「体調予報」を出し、ユーザーの体の様子を水槽のオオサンショウウオ（ドット絵）で見せる iPhone アプリです。オーナーは岡部真央さん（以下「オーナー」）。

**最初に読むもの（この順で）**

1. このファイル
2. `AGENTS.md`（Expo の注意点。Expo の API は記憶で書かず、必ず版に合ったドキュメントを読む）
3. `docs/SPEC.md`（作るものの仕様。迷ったらここが正）
4. `docs/prototype/`（動く見本。見た目・動き・数値の正解。`index.html` をブラウザで開ける。`screens/` に画面写真）
5. `docs/idea-book.md`（アイデア帳。背景と、まだ先の案。SPEC と食い違うときは SPEC が正）
6. `docs/progress.md`（どこまで進んだか・オーナーが決めたこと。いちばん下の「引き継ぎ・次にやること」から続ける）

## 作業環境の前提

- オーナーの PC は **Windows**。Mac も Xcode もない。iOS のビルドは **EAS Build（Expo のクラウドの Mac）**、提出は **EAS Submit**。`ios/` `android/` は手で作らない（CNG）。
- 手元の実機は iPhone と Apple Watch（Series 8 以降）。シミュレーターは使えない。
- 確認の方法は段階で変わる：
  - Phase 1〜5 は **Expo Go で動く範囲**で作る（Skia・Reanimated・expo-audio・react-native-svg・expo-blur・expo-haptics など、Expo Go に入っているものだけ）。オーナーは `npx expo start --tunnel` の QR を iPhone の Expo Go で読んで確認する。Apple Developer Program に入る前でも見られるようにするため。
  - ヘルスケア・ウィジェット・背景更新・買い切りは **開発ビルド**が要る（Phase 6 以降。Apple Developer Program の登録が前提）。Expo Go ではデモデータに切り替わるようにしておく（今の `src/health.ios.ts` と同じ考え方）。
- パッケージは `npx expo install <pkg>`。入れる前に、Expo Go に入っているか・SDK の版に合うかを docs で確かめる。

## 進め方

- `docs/SPEC.md` の「フェーズ」の順に進める。1フェーズ = 1つ以上の git コミット。各フェーズの終わりに：
  1. `npx tsc --noEmit` と `npx expo lint`、`scripts/` のテストを通す
  2. `docs/progress.md` に「やったこと／オーナーに iPhone で見てほしいところ（箇条書き）／決めてほしいこと」を追記
  3. オーナーに短く報告して、確認をもらってから次へ
- 見た目と動きは `docs/prototype` を正にする。数値（大きさ、速さ、確率、色）は `docs/prototype/src/app.js` と `tank.js` から写す。「だいたい同じ」ではなく同じにする。
- 質問するときは、選べる形（1〜3個の選択肢＋おすすめ）で聞く。オーナーはボタンで答えられる聞き方を好む。
- 長い説明より、iPhone で見られる状態にして見せる。

## オーナーにしかできないこと（ここに来たら止まって頼む）

- Expo アカウント作成・`eas login`、Apple Developer Program の登録と支払い、App Store Connect でのアプリ作成、2ファクタ認証のコード入力、Apple の契約への同意
- アプリ名・Bundle ID・プライバシーポリシーの URL を決めること
- 実機での確認（ヘルスケアの許可、通知、ウィジェットの追加）
- App Store に「提出する」ボタンを押すこと

パスワード・認証コード・カード番号を聞き出したり、ファイルに書いたりしない。秘密情報（API キー、証明書、`.env`）はコミットしない。EAS の認証情報は EAS に管理させる。

## 守ること（アプリの中身）

- **医療機器ではない**。診断・治療のように読める言葉を使わない（「〜の病気かも」「治る」など）。予報は「目安」。大きな変化が何日も続いたときだけ受診をすすめる一文を出す。
- **健康データは端末の外に出さない**（自分のサーバーを持たない）。分析ツール・広告 SDK は入れない。
- **生き物は話さない**。セリフ・吹き出しは作らない。お知らせ・通知はアプリの言葉で出す。
- 研究の確かさの表示（●の数、「研究がたくさん」など）は画面に出さない。研究メモ（1〜2文＋出典）だけ出す。
- 広告・ガチャ・月額課金は入れない。健康に関わる表示と自動記録は無料。
- 音・絵は自前で作る（コードで生成）。著作権のある素材を使わない。
- 「視差効果を減らす」がオンなら、カメラの動き・揺れを止める。

## コードの方針

- TypeScript。ルートは `src/app/`（Expo Router）。画面以外は `src/` の下に分ける。
- 純粋な計算（予報、色の決まり、成長、生き物の状態）は UI から切り離し、`scripts/` でテストする（今の `scripts/test-forecast.ts` と同じ形）。
- 今あるコードの扱い：
  - そのまま使う：`forecast.ts`（体調予報）、`health.ios.ts` / `health.ts`、`weather.ts`（Open-Meteo）、`pressure.ts`（iPhone の気圧計）、`notify.ts`、`background.ts`、`dates.ts`、`storage.ts`、`theme.ts`（文字の修正ずみ）
  - 置き換える：`town.ts` `TownView.tsx` `src/app/town.tsx`（からだの町）→ 水槽とオオサンショウウオ
  - `README.md` は新しい中身に書き直す
- 色・余白・文字の大きさは `docs/SPEC.md` の「デザイン」の値を `theme.ts` にまとめて使う。
