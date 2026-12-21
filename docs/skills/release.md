# release

- release-please（GITHUB_TOKEN方式）がリリースPRを作る
- リリースPRはCI全成功・未resolveゼロでマージする（CIが自動起動しない場合は空コミットで起動する）
- マージ後はタグ／リリースとビルド済みCLIのスモーク実行を確認する
