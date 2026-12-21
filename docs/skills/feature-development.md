# feature-development

1. Issueを作る
2. 既存実装と重複していないか検索する
3. テストを書いてから実装する
4. `npm ci`（lockfile整合）・`npm test`・`npm run typecheck`・`npm run lint`・`npm run build` を通す
5. PR本文に概要・テスト結果・KPT振り返り（Try≥1）を書き、`Closes #n` を付ける
