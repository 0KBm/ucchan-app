# はじめに（真央さん用）

このフォルダを Claude Code に渡すと、仕様どおりにアプリを作っていけます。

## 1. Windows で準備するもの

1. **Node.js**（LTS 版）を入れる：https://nodejs.org
2. **Git** を入れる：https://git-scm.com/download/win
3. **Claude Code** を入れる（公式の手順どおり）
4. このフォルダ（`ucchan-app`）を、たとえば `ドキュメント` の中に置く
5. Claude Code でこのフォルダを開き、下の「Claude Code に送る文」を貼って送る

## 2. iPhone で準備するもの

- App Store から **Expo Go** を入れる（Phase 1〜5 はこれで見られる。お金はかからない）
- **Expo のアカウント**（無料）：https://expo.dev/signup

## 3. あとで必要になるもの（Phase 6 から）

- **Apple Developer Program**（年99米ドル相当、自動更新）。iPhone の「Apple Developer」アプリから個人で登録できる
  - 支払いは Apple Account に登録した支払い方法。**ギフトカードの残高（Apple Account 残高）は使えない**
  - 運転免許証などの写真つき本人確認書類が要る
- ヘルスケア・ウィジェット・App Store への提出は、ここに登録してからになる

## 4. Claude Code に送る文

```
このフォルダは、私（岡部真央）が作っている iPhone アプリ「体調予報 × オオサンショウウオ」のプロジェクトです。

まず CLAUDE.md、AGENTS.md、docs/SPEC.md を読んでください。見た目と動きは docs/prototype/index.html（ブラウザで開ける動く見本）と docs/prototype/screens/ の画面写真が正解です。docs/idea-book.md は背景資料です。

そのうえで、docs/SPEC.md の「8. フェーズ」を Phase 0 から順に、App Store に提出する手前まで進めてください。

- 各フェーズの終わりに、型チェック・lint・テストを通して git にコミットし、docs/progress.md に「やったこと／iPhone で見てほしいところ／決めてほしいこと」を書いてから、私に報告して確認を待ってください。
- 私にしかできないこと（アカウント登録、支払い、ログイン、認証コード、実機での確認、提出ボタン）に来たら、やることを番号つきの手順で書いて止まってください。
- 質問は、選択肢（おすすめつき）で聞いてください。
- 私の PC は Windows で、Mac はありません。iOS のビルドと提出は EAS を使ってください。

最初に、全体の進め方を10行くらいで説明してから Phase 0 を始めてください。
```
