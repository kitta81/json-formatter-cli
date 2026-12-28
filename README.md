# JSON整形・検証CLI

標準入力やファイルのJSONを整形・検証し、トップレベルキー一覧やパス指定の値抽出もできるCLIツールです。

## 使い方

GitHubから直接実行できます（npmへの公開はしていません）。

```bash
# 標準入力を整形（インデント2）
echo '{"name":"taro","tags":["a","b"]}' | npx github:kitta81/json-formatter-cli

# ファイルを整形
npx github:kitta81/json-formatter-cli data.json

# 圧縮して出力（--compact の別名）
echo '{ "a" : [ 1, 2 ] }' | npx github:kitta81/json-formatter-cli --minify

# 検証のみ（不正なJSONは終了コード1）
npx github:kitta81/json-formatter-cli --check data.json

# トップレベルキー一覧
echo '{"name":"taro","age":20}' | npx github:kitta81/json-formatter-cli --keys

# ネストの深さを表示
echo '{"a":{"b":[1]}}' | npx github:kitta81/json-formatter-cli --depth

# トップレベル配列の長さを表示
echo '[1,2,3]' | npx github:kitta81/json-formatter-cli --length

# トップレベル文字列の長さを表示
echo '"hello"' | npx github:kitta81/json-formatter-cli --strlen

# トップレベルの型を表示
echo '[1,2,3]' | npx github:kitta81/json-formatter-cli --type

# トップレベルのキー数・要素数を表示
echo '{"name":"taro","age":20}' | npx github:kitta81/json-formatter-cli --count

# トップレベルの値を一覧表示
echo '{"name":"taro","age":20}' | npx github:kitta81/json-formatter-cli --values

# トップレベルの真偽値・nullの個数を表示
echo '{"a":true,"b":null,"c":1}' | npx github:kitta81/json-formatter-cli --literals

# パスの値を抽出（文字列はそのまま、それ以外は整形JSON）
echo '{"user":{"name":"taro"}}' | npx github:kitta81/json-formatter-cli --get user.name
echo '{"items":[{"id":1}]}' | npx github:kitta81/json-formatter-cli --get items[0].id
```

出力例:

```text
$ echo '{"name":"taro","tags":["a","b"]}' | npx github:kitta81/json-formatter-cli
{
  "name": "taro",
  "tags": [
    "a",
    "b"
  ]
}
```

オプション:

- `--check` 検証のみ行う（有効なら「有効なJSONです」と表示）
- `--keys` トップレベルキーを1行1件で一覧表示
- `--depth` ネストの深さを表示（スカラー=0、空の `{}` / `[]`=1、`{"a":{"b":1}}`=2）
- `--length` トップレベル配列の長さ（要素数）を表示。配列以外はエラー
- `--strlen` トップレベル文字列の長さ（コードポイント数、サロゲートペアは1文字）を表示。文字列以外はエラー
- `--type` トップレベルの型（object / array / string / number / boolean / null）を表示
- `--count` トップレベルのキー数（オブジェクト）／要素数（配列）を表示。スカラーはエラー
- `--values` トップレベルの値（オブジェクト）／要素（配列）を1行1件で一覧表示。文字列はそのまま、それ以外は1行JSON。スカラーはエラー
- `--literals` トップレベルの値（オブジェクト）／要素（配列）のうち真偽値・nullの個数を表示。ネストした中は数えない。スカラーはエラー
- `--get <path>` パスの値を抽出（`a.b.0.c` / `a[0].b` 形式）
- `--indent <n>` インデント幅（0〜10、既定2）
- `-c` / `--compact` / `--minify` 改行・空白なしの1行で出力（`--minify` は `--compact` の別名）
- `--sort-keys` キーを再帰的に昇順へ並べ替える
- `-o <file>` / `--output <file>` 結果を標準出力ではなくファイルへ書き出す（上書き）
- `-h` / `--help`、`-v` / `--version`

`--check` / `--keys` / `--depth` / `--length` / `--strlen` / `--type` / `--count` / `--values` / `--literals` / `--get` は同時に指定できません。不正なJSON、存在しないパス、不明なオプションは標準エラーに理由を出し、終了コード1で終えます。

## 開発

```bash
npm ci
npm test
npm run typecheck
npm run lint
npm run build
echo '{"a":1}' | node dist/cli.js
```

バージョン管理とCHANGELOG生成はrelease-please（既定の `GITHUB_TOKEN` 方式）で行います。
