# 進み具合

Claude Code が各フェーズの終わりに追記します。

---

## Phase 0 準備（2026-12-12）

### やったこと

- `npm ci` で依存を入れ直した（Expo SDK 58 のまま。58.1.3 が今の最新の安定版。59 はまだベータ）
- `npx expo install --fix` で SDK 58 の中の小さな版のずれを直した（expo 58.1.3、expo-router 58.1、expo-dev-client 58.0.23）
- `expo-symbols` が必要とする `expo-font` を追加した
- `npx expo-doctor`：**20/20 通過**
- `npx expo lint` を使えるようにした（`eslint.config.js`）。町のコードにあった lint のエラー5つと注意3つを直した（町は Phase 1 で消すので最小限）
- `npx tsc --noEmit`：通過。`npm test`（予報と町のテスト）：全部 OK
- `npx expo export --platform ios` で、iPhone 向けの JS がまとまること（Expo Go で開くときと同じ作業）を確かめた
- git を始めて、最初のコミットをした

### iPhone で見てほしいところ

今のアプリ（「今日」と「町」の2タブ。Phase 1 で作り替える前のもの）が、Expo Go で開くかどうかだけ見てください。

- アプリが開いて、「今日」の予報が出る
- 「町」タブに切り替えられる

### 決めてほしいこと

1. **コードの受け渡し方**：このクラウドの作業場所から真央さんの Windows にどう渡すか（おすすめ：GitHub の非公開リポジトリ）
2. **アプリ名**（ホーム画面に出る名前）：今は `体調予報`。App Store に出す名前（30文字まで、ほかのアプリと重ならない名前）は提出のときに別に決められる
3. **Bundle ID**：今は仮の `com.example.taichoyohou`。Phase 6（開発ビルド）までに決める。App Store Connect に登録したあとは変えられない

### メモ

- SDK 58 では、`npx expo start --tunnel` を使う前に `npx expo login`（Expo アカウントでのログイン）が要る（ログインしないとトンネルが作れない）
- 天気の Open-Meteo は「非商用なら無料」。買い切りで売るアプリは商用になるので、提出の前に有料プランか別の天気サービスかを決める必要がある（Phase 9 の前に聞きます）

### 決まったこと（12/12）

- コードの受け渡し：GitHub の非公開リポジトリ（真央さんがリポジトリを作ってから、Claude が送る）
- アプリ名：Phase 8 で決める（それまでは `体調予報`）
- Bundle ID：Phase 6 の前にもう一度聞く
