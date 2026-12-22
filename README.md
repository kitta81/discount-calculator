# 割引・割合計算ツール

![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fkitta81%2Fdiscount-calculator%2Fmetrics%2Fmetrics%2Fbadge.json)

割引後の価格・割引額・税込価格、割引後価格からの元価格の逆算、割合・増減率を入力するたびに即計算する日常計算ツール。計算はブラウザ内だけで行われ、入力値だけがブラウザの localStorage に保存される。バックエンドはない。

公開先: https://kitta81.github.io/discount-calculator/

## 開発ルール

開発の進め方・規約は [AGENTS.md](AGENTS.md) にまとめています。作業前に必ず目を通してください。タスク別の手順書は [docs/skills/](docs/skills/) にあります。機能仕様は [docs/spec.md](docs/spec.md)、設計は [docs/design.md](docs/design.md) が正です。

## 開発

最初に依存関係をインストールしてください。

- `npm ci` — 依存関係のインストール（初回のみ）
- `npm run dev` — 開発サーバー
- `npm run typecheck` — 型チェック（tsc）
- `npm test` — テスト（Vitest + React Testing Library）
- `npm run test:coverage` — カバレッジ付きテスト
- `npm run build` — ビルド（`dist/` に出力）
- `npm run test:e2e` — E2Eテスト（Playwright、要ブラウザ）

## 機能

- 元価格・割引率・消費税率から割引額・割引後価格・消費税額・税込価格を即計算（円未満切り捨て）
- 消費税率10%／8%（軽減）の切り替えボタン（任意の率も入力可）
- 割引後の価格と割引率から元価格を逆算
- 部分／全体の割合と、変更前→変更後の増減率
- 入力値を localStorage に保存し、再訪時に復元される。計算結果は保存しない
- 日本語UI、OS連動ダークモード、PWA（ホーム画面に追加可能）

## リリース

- バージョン管理と変更履歴（CHANGELOG）の生成には release-please を使用する（既定の `GITHUB_TOKEN` 方式）
- コミットメッセージの先頭に `feat:`（新機能）、`fix:`（修正）などの種別を付けると、バージョン番号と変更履歴に反映される

## CI/CD

- PR 作成時：GitHub Actions（CI）が型チェック・Lint・カバレッジ付きテスト・ビルド・E2Eテストを実行し、カバレッジレポートをアーティファクトに保存
- README 上部のバッジで最新のカバレッジ（lines）を表示（metrics ブランチの `metrics/badge.json` から自動更新。色は 90%以上で緑、80%以上で黄、それ以下で赤）
- PR 作成時：プレビュー環境が自動で用意され、確認用URLがPRにコメントされる
- main へのマージ時：GitHub Pages（gh-pages ブランチ）へ自動デプロイ
