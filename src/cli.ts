#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  formatExtracted,
  formatValueLine,
  formatJson,
  getByPath,
  jsonDepth,
  parseJson,
  topLevelArrayLength,
  topLevelStringLength,
  topLevelCount,
  topLevelLiteralCount,
  topLevelKeys,
  topLevelValues,
  topLevelType,
} from "./json.js";
import { getVersion } from "./version.js";

const HELP = `JSON整形・検証CLI

使い方:
  json-formatter-cli [オプション] [ファイル]
  cat data.json | json-formatter-cli [オプション]

ファイルを指定しない場合（または "-"）は標準入力を読みます。
既定ではJSONをインデント2で整形して出力します。
不正なJSONの場合は標準エラーに理由を出し、終了コード1で終えます。

オプション:
  --check          検証のみ行う（有効なら「有効なJSONです」と表示）
  --keys           トップレベルキーを1行1件で一覧表示
  --depth          ネストの深さを表示（スカラー=0、空の{} / []=1）
  --length         トップレベル配列の長さ（要素数）を表示
  --strlen         トップレベル文字列の長さ（コードポイント数）を表示
  --type           トップレベルの型（object / array / string / number / boolean / null）を表示
  --count          トップレベルのキー数（オブジェクト）／要素数（配列）を表示
  --values         トップレベルの値（オブジェクト）／要素（配列）を1行1件で一覧表示
  --literals       トップレベルの値／要素のうち真偽値・nullの個数を表示
  --get <path>     パスの値を抽出（例: --get user.name / --get items[0].id）
  --indent <n>     インデント幅（0〜10、既定2）
  -c, --compact, --minify  改行・空白なしの1行で出力（--minify は --compact の別名）
  --sort-keys      キーを再帰的に昇順へ並べ替える
  -o, --output <file>  結果を標準出力ではなくファイルへ書き出す
  -h, --help       このヘルプを表示
  -v, --version    バージョンを表示
`;

export interface CliOptions {
  check: boolean;
  keys: boolean;
  depth: boolean;
  length: boolean;
  strlen: boolean;
  type: boolean;
  count: boolean;
  values: boolean;
  literals: boolean;
  getPath: string | undefined;
  indent: number;
  compact: boolean;
  sortKeys: boolean;
  file: string | undefined;
  outputFile: string | undefined;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    check: false,
    keys: false,
    depth: false,
    length: false,
    strlen: false,
    type: false,
    count: false,
    values: false,
    literals: false,
    getPath: undefined,
    indent: 2,
    compact: false,
    sortKeys: false,
    file: undefined,
    outputFile: undefined,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case "--check":
        options.check = true;
        break;
      case "--keys":
        options.keys = true;
        break;
      case "--depth":
        options.depth = true;
        break;
      case "--length":
        options.length = true;
        break;
      case "--strlen":
        options.strlen = true;
        break;
      case "--type":
        options.type = true;
        break;
      case "--count":
        options.count = true;
        break;
      case "--values":
        options.values = true;
        break;
      case "--literals":
        options.literals = true;
        break;
      case "-c":
      case "--compact":
      case "--minify":
        options.compact = true;
        break;
      case "--sort-keys":
        options.sortKeys = true;
        break;
      case "--get": {
        const value = argv[++i];
        if (value === undefined) {
          throw new Error("--get にはパスが必要です（例: --get user.name）");
        }
        options.getPath = value;
        break;
      }
      case "-o":
      case "--output": {
        const value = argv[++i];
        if (value === undefined || value.startsWith("-")) {
          throw new Error("-o / --output には出力先ファイルが必要です");
        }
        if (options.outputFile !== undefined) {
          throw new Error("出力先ファイルは1つだけ指定できます");
        }
        options.outputFile = value;
        break;
      }
      case "--indent": {
        const value = argv[++i];
        if (value === undefined || !/^\d+$/.test(value) || Number(value) > 10) {
          throw new Error("--indent には0〜10の整数が必要です");
        }
        options.indent = Number(value);
        break;
      }
      case "-":
        if (options.file !== undefined) {
          throw new Error("ファイルは1つだけ指定できます");
        }
        options.file = "-";
        break;
      default:
        if (arg.startsWith("-")) {
          throw new Error(`不明なオプション: ${arg}`);
        }
        if (options.file !== undefined) {
          throw new Error("ファイルは1つだけ指定できます");
        }
        options.file = arg;
    }
  }
  const modes = [
    options.check,
    options.keys,
    options.depth,
    options.length,
    options.strlen,
    options.type,
    options.count,
    options.values,
    options.literals,
    options.getPath !== undefined,
  ].filter(Boolean);
  if (modes.length > 1) {
    throw new Error(
      "--check / --keys / --depth / --length / --strlen / --type / --count / --values / --literals / --get は同時に指定できません",
    );
  }
  return options;
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf-8");
}

export async function main(argv: string[]): Promise<number> {
  if (argv.includes("-h") || argv.includes("--help")) {
    process.stdout.write(HELP);
    return 0;
  }
  if (argv.includes("-v") || argv.includes("--version")) {
    process.stdout.write(`${getVersion()}\n`);
    return 0;
  }
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
  let text: string;
  try {
    text =
      options.file === undefined || options.file === "-"
        ? await readStdin()
        : await readFile(options.file, "utf-8");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${options.file}: ${message}\n`);
    return 1;
  }
  try {
    const value = parseJson(text);
    const formatOptions = {
      indent: options.indent,
      compact: options.compact,
      sortKeys: options.sortKeys,
    };
    const output = ((): string => {
      if (options.check) {
        return "有効なJSONです\n";
      }
      if (options.depth) {
        return `${jsonDepth(value)}\n`;
      }
      if (options.length) {
        return `${topLevelArrayLength(value)}\n`;
      }
      if (options.strlen) {
        return `${topLevelStringLength(value)}\n`;
      }
      if (options.type) {
        return `${topLevelType(value)}\n`;
      }
      if (options.count) {
        return `${topLevelCount(value)}\n`;
      }
      if (options.literals) {
        return `${topLevelLiteralCount(value)}\n`;
      }
      if (options.values) {
        const values = topLevelValues(value);
        return values.length > 0
          ? values.map((v) => formatValueLine(v, { sortKeys: options.sortKeys })).join("\n") + "\n"
          : "";
      }
      if (options.keys) {
        const keys = topLevelKeys(value);
        return keys.length > 0 ? keys.join("\n") + "\n" : "";
      }
      if (options.getPath !== undefined) {
        return formatExtracted(getByPath(value, options.getPath), formatOptions) + "\n";
      }
      return formatJson(value, formatOptions) + "\n";
    })();
    if (options.outputFile !== undefined) {
      try {
        await writeFile(options.outputFile, output, "utf-8");
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        process.stderr.write(`${options.outputFile}: ${message}\n`);
        return 1;
      }
    } else {
      process.stdout.write(output);
    }
    return 0;
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}

// テストから import されたときは実行しない（直接実行時のみ main を走らせる）。
function isDirectRun(): boolean {
  if (process.argv[1] === undefined) {
    return false;
  }
  try {
    // bin のシンボリックリンク経由でも一致するよう実パスで比べる。
    return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
}
if (isDirectRun()) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 1;
    },
  );
}
