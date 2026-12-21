# AGENTS.md — JSON整形・検証CLI 開発ハーネス

このリポジトリで作業するエージェント（および人間）は、作業を始める前にこのファイルを読み、ここに書かれたルールに従うこと。タスク別の手順は `docs/skills/` にある。

## プロジェクト概要

- 標準入力やファイルのJSONを整形・検証し、トップレベルキー一覧（`--keys`）やパス指定の値抽出（`--get`）もできるCLI
- TypeScript + Vitest。Webテンプレートは流用せず、Pagesも使わない
- 配布はGitHubから直接実行（`npx github:kitta81/json-formatter-cli`）が既定。npm公開はしない（公開する場合は別途決定する）
- バージョン管理とCHANGELOG生成はrelease-please（既定の `GITHUB_TOKEN` 方式、シークレットなし）

主なコマンド: `npm test` / `npm run typecheck` / `npm run lint` / `npm run build`

## 仕様と設計

- 機能仕様の正は [docs/spec.md](docs/spec.md)。仕様が変わるPRでは同じPRで更新すること
- ロジックは `src/json.ts`、引数解釈と入出力は `src/cli.ts`、バージョンは `src/version.ts`（`package.json` 由来、固定文字列禁止）
- 不正なJSON・存在しないパス・不明なオプションは標準エラー＋終了コード1

## 作業の進め方

1. 作業はIssueから始める
2. mainから作業ブランチを切り、PRを作る。mainへ直接コミットしない（初期pushを除く）
3. PRに `Closes #n` でIssueを紐付ける
4. CI全て成功・Gemini指摘の未resolveゼロ・テスト通過でマージする。条件を満たさないものはマージせず止まって報告する
5. マージ後はリリース／タグと、ビルド済みCLIのスモーク実行（`--version` が `package.json` と一致すること含む）を確認する

## コミット規約

- 日本語Conventional Commits（例: `feat: 〇〇を追加する`）
- `Co-authored-by` は付けない

## テスト要件

- ロジック変更には単体テストを追加する。`npm ci` がnode_modulesなしで通ること（lockfile整合）を確認する

## レビュー対応の原則

- 指摘はコードで妥当性を検証してから直す。誤指摘は根拠付きで返信する。どちらもスレッドをresolveする
- 修正push後は再レビューも再確認する。レビュー未着は未着と言う

## タスク完了時の振り返り

- PR本文にKPT形式（Keep / Problem / Try）で書く。Tryは必ず1つ以上
