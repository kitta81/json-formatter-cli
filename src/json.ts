/** JSONの解析・整形・抽出ロジック。CLI入出力から分離して単体テストする。 */

export class JsonParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JsonParseError";
  }
}

/** テキストをJSONとして解析する。不正な場合は JsonParseError を投げる。 */
export function parseJson(text: string): unknown {
  if (text.trim() === "") {
    throw new JsonParseError("入力が空です。JSONテキストを指定してください");
  }
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new JsonParseError(`不正なJSONです: ${detail}`);
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** オブジェクトのキーを再帰的に昇順へ並べ替えた値を返す。 */
export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortKeysDeep(item));
  }
  if (isPlainObject(value)) {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortKeysDeep(value[key]);
    }
    return sorted;
  }
  return value;
}

export interface FormatOptions {
  /** インデント幅（半角スペース数）。compact 時は無視される。 */
  indent?: number;
  /** 改行・空白なしの1行で出力する。 */
  compact?: boolean;
  /** キーを再帰的に昇順へ並べ替える。 */
  sortKeys?: boolean;
}

/** 値をJSON文字列へ整形する（末尾改行は付けない）。 */
export function formatJson(value: unknown, options: FormatOptions = {}): string {
  const target = options.sortKeys ? sortKeysDeep(value) : value;
  if (options.compact) {
    return JSON.stringify(target);
  }
  return JSON.stringify(target, null, options.indent ?? 2);
}

/** トップレベルが配列ならその要素数を返す。それ以外はエラー。 */
export function topLevelArrayLength(value: unknown): number {
  if (!Array.isArray(value)) {
    throw new Error("トップレベルが配列ではないため、長さを表示できません");
  }
  return value.length;
}

/** トップレベルが文字列ならそのコードポイント数を返す。それ以外はエラー。 */
export function topLevelStringLength(value: unknown): number {
  if (typeof value !== "string") {
    throw new Error("トップレベルが文字列ではないため、文字列の長さを表示できません");
  }
  return [...value].length;
}

/** トップレベルがオブジェクトなら値一覧（キー出現順）、配列なら要素一覧を返す。スカラーはエラー。 */
export function topLevelValues(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return [...value];
  }
  if (isPlainObject(value)) {
    return Object.values(value);
  }
  throw new Error("トップレベルがオブジェクト／配列ではないため、値を一覧できません");
}

/**
 * 値一覧の1件分の表示文字列。文字列はそのまま、それ以外は1行JSON。
 * sortKeys 指定時はネストしたオブジェクトのキーを再帰的に昇順へ並べ替える。
 */
export function formatValueLine(value: unknown, options: { sortKeys?: boolean } = {}): string {
  if (typeof value === "string") {
    return value;
  }
  return formatJson(value, { compact: true, sortKeys: options.sortKeys });
}

/** トップレベルがオブジェクトならその値、配列ならその要素のうち真偽値・nullの個数を返す。ネスト内は数えず、スカラーはエラー。 */
export function topLevelLiteralCount(value: unknown): number {
  if (!Array.isArray(value) && !isPlainObject(value)) {
    throw new Error("トップレベルがオブジェクト／配列ではないため、真偽値・nullの個数を表示できません");
  }
  const items = Array.isArray(value) ? value : Object.values(value);
  let count = 0;
  for (const item of items) {
    if (typeof item === "boolean" || item === null) {
      count++;
    }
  }
  return count;
}

/** トップレベルがオブジェクトならそのキー一覧を返す。それ以外はエラー。 */
/** トップレベルがオブジェクトならキー数、配列なら要素数を返す。スカラーはエラー。 */
export function topLevelCount(value: unknown): number {
  if (Array.isArray(value)) {
    return value.length;
  }
  if (isPlainObject(value)) {
    return Object.keys(value).length;
  }
  throw new Error("トップレベルがオブジェクト／配列ではないため、件数を表示できません");
}

export function topLevelKeys(value: unknown): string[] {
  if (!isPlainObject(value)) {
    throw new Error("トップレベルがオブジェクトではないため、キーを一覧できません");
  }
  return Object.keys(value);
}

/**
 * パス文字列をセグメントへ分解する。
 * `a.b.0.c` と `a[0].b` の両方を受け付ける。
 */
export function parsePath(path: string): string[] {
  const trimmed = path.trim();
  if (trimmed === "") {
    throw new Error("パスが空です");
  }
  const segments: string[] = [];
  for (const part of trimmed.split(".")) {
    if (part === "") {
      throw new Error(`パスが不正です: ${path}`);
    }
    const match = /^([^[\]]*)((?:\[[^[\]]+\])*)$/.exec(part);
    if (!match) {
      throw new Error(`パスが不正です: ${path}`);
    }
    if (match[1] !== "") {
      segments.push(match[1]);
    }
    const brackets = match[2].match(/\[([^[\]]+)\]/g) ?? [];
    for (const bracket of brackets) {
      segments.push(bracket.slice(1, -1));
    }
    if (match[1] === "" && brackets.length === 0) {
      throw new Error(`パスが不正です: ${path}`);
    }
  }
  return segments;
}

/** パスで値を抽出する。見つからない場合は undefined ではなくエラーを投げる。 */
export function getByPath(value: unknown, path: string): unknown {
  const segments = parsePath(path);
  let current: unknown = value;
  for (const segment of segments) {
    if (Array.isArray(current)) {
      if (!/^\d+$/.test(segment)) {
        throw new Error(`パスが見つかりません: ${path}（"${segment}" は配列の添字ではありません）`);
      }
      const index = Number(segment);
      if (index >= current.length) {
        throw new Error(`パスが見つかりません: ${path}（添字 ${index} は範囲外です）`);
      }
      current = current[index];
    } else if (isPlainObject(current)) {
      if (!Object.prototype.hasOwnProperty.call(current, segment)) {
        throw new Error(`パスが見つかりません: ${path}（キー "${segment}" がありません）`);
      }
      current = current[segment];
    } else {
      throw new Error(`パスが見つかりません: ${path}（"${segment}" の手前がオブジェクト／配列ではありません）`);
    }
  }
  return current;
}

/** 抽出した値の表示文字列。文字列はそのまま、それ以外は整形したJSON。 */
export function formatExtracted(value: unknown, options: FormatOptions = {}): string {
  if (typeof value === "string") {
    return value;
  }
  return formatJson(value, options);
}

/**
 * 最大のネスト深さを返す。スカラーは 0、空のオブジェクト／配列は 1、
 * `{"a":{"b":1}}` は 2（オブジェクトの階層数）。
 * 深い入力でも再帰で落ちないようスタックで辿る。
 */
export function jsonDepth(value: unknown): number {
  if (!Array.isArray(value) && !isPlainObject(value)) return 0;
  let max = 0;
  // スカラーは積まず、コンテナだけを辿る（大きな入力での無駄な生成を避ける）
  const stack: { value: unknown[] | Record<string, unknown>; depth: number }[] = [
    { value, depth: 1 },
  ];
  while (stack.length > 0) {
    const current = stack.pop() as {
      value: unknown[] | Record<string, unknown>;
      depth: number;
    };
    if (current.depth > max) max = current.depth;
    const children = Array.isArray(current.value)
      ? current.value
      : Object.values(current.value);
    for (const item of children) {
      if (Array.isArray(item) || isPlainObject(item)) {
        stack.push({ value: item, depth: current.depth + 1 });
      }
    }
  }
  return max;
}

/** トップレベルの型名（object / array / string / number / boolean / null）を返す。 */
export function topLevelType(
  value: unknown,
): "object" | "array" | "string" | "number" | "boolean" | "null" {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (isPlainObject(value)) return "object";
  const type = typeof value;
  if (type === "string" || type === "number" || type === "boolean") {
    return type;
  }
  throw new Error(`想定外の型です: ${type}`);
}
