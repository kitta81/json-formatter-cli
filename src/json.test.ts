import { describe, expect, it } from "vitest";
import {
  formatExtracted,
  formatValueLine,
  formatJson,
  getByPath,
  jsonDepth,
  JsonParseError,
  parseJson,
  parsePath,
  sortKeysDeep,
  topLevelArrayLength,
  topLevelStringLength,
  topLevelCount,
  topLevelLiteralCount,
  topLevelKeys,
  topLevelValues,
  topLevelType,
} from "./json.js";

describe("parseJson", () => {
  it("オブジェクトを解析する", () => {
    expect(parseJson('{"a":1,"b":[true,null]}')).toEqual({ a: 1, b: [true, null] });
  });
  it("配列・数値・文字列・nullも解析する", () => {
    expect(parseJson("[1,2]")).toEqual([1, 2]);
    expect(parseJson("42")).toBe(42);
    expect(parseJson('"hi"')).toBe("hi");
    expect(parseJson("null")).toBeNull();
  });
  it("不正なJSONは JsonParseError", () => {
    expect(() => parseJson("{a:1}")).toThrow(JsonParseError);
    expect(() => parseJson('{"a":}')).toThrow(/不正なJSONです/);
    expect(() => parseJson("[1,]")).toThrow(JsonParseError);
  });
  it("空入力はエラー", () => {
    expect(() => parseJson("")).toThrow(/入力が空です/);
    expect(() => parseJson("  \n ")).toThrow(/入力が空です/);
  });
});

describe("formatJson", () => {
  it("既定はインデント2で整形する", () => {
    expect(formatJson({ a: 1, b: { c: 2 } })).toBe(
      '{\n  "a": 1,\n  "b": {\n    "c": 2\n  }\n}',
    );
  });
  it("インデント幅を指定できる", () => {
    expect(formatJson({ a: 1 }, { indent: 4 })).toBe('{\n    "a": 1\n}');
    expect(formatJson({ a: 1 }, { indent: 0 })).toBe('{"a":1}');
  });
  it("compact は1行に圧縮する", () => {
    expect(formatJson({ a: [1, 2] }, { compact: true })).toBe('{"a":[1,2]}');
  });
  it("日本語はエスケープせずそのまま出す", () => {
    expect(formatJson({ 名前: "あいう" }, { compact: true })).toBe('{"名前":"あいう"}');
  });
  it("sortKeys でキーを昇順にする", () => {
    expect(formatJson({ b: 1, a: 2 }, { compact: true, sortKeys: true })).toBe(
      '{"a":2,"b":1}',
    );
  });
});

describe("sortKeysDeep", () => {
  it("ネストしたオブジェクトと配列内も並べ替える", () => {
    expect(sortKeysDeep({ b: [{ d: 1, c: 2 }], a: 1 })).toEqual({
      a: 1,
      b: [{ c: 2, d: 1 }],
    });
    expect(Object.keys(sortKeysDeep({ b: 1, a: 2 }) as object)).toEqual(["a", "b"]);
  });
  it("プリミティブはそのまま", () => {
    expect(sortKeysDeep(3)).toBe(3);
    expect(sortKeysDeep(null)).toBeNull();
  });
});

describe("topLevelKeys", () => {
  it("トップレベルキーを順序どおり返す", () => {
    expect(topLevelKeys({ b: 1, a: 2 })).toEqual(["b", "a"]);
    expect(topLevelKeys({})).toEqual([]);
  });
  it("オブジェクト以外はエラー", () => {
    expect(() => topLevelKeys([1])).toThrow(/トップレベルがオブジェクトではない/);
    expect(() => topLevelKeys("x")).toThrow();
    expect(() => topLevelKeys(null)).toThrow();
  });
});

describe("parsePath", () => {
  it("ドット区切りを分解する", () => {
    expect(parsePath("user.name")).toEqual(["user", "name"]);
    expect(parsePath("a")).toEqual(["a"]);
  });
  it("添字表記を受け付ける", () => {
    expect(parsePath("items[0].id")).toEqual(["items", "0", "id"]);
    expect(parsePath("items.0.id")).toEqual(["items", "0", "id"]);
    expect(parsePath("[0]")).toEqual(["0"]);
  });
  it("空・不正なパスはエラー", () => {
    expect(() => parsePath("")).toThrow();
    expect(() => parsePath("a..b")).toThrow();
    expect(() => parsePath("a[")).toThrow();
  });
});

describe("getByPath", () => {
  const data = { user: { name: "taro", tags: ["x", "y"] }, count: 3 };
  it("ネストした値を抽出する", () => {
    expect(getByPath(data, "user.name")).toBe("taro");
    expect(getByPath(data, "count")).toBe(3);
    expect(getByPath(data, "user.tags[1]")).toBe("y");
    expect(getByPath(data, "user")).toEqual({ name: "taro", tags: ["x", "y"] });
  });
  it("値が null でも抽出できる（見つからない扱いにしない）", () => {
    expect(getByPath({ a: null }, "a")).toBeNull();
  });
  it("存在しないキーはエラー", () => {
    expect(() => getByPath(data, "user.age")).toThrow(/パスが見つかりません/);
  });
  it("範囲外の添字はエラー", () => {
    expect(() => getByPath(data, "user.tags[9]")).toThrow(/範囲外/);
  });
  it("プリミティブの先を辿るとエラー", () => {
    expect(() => getByPath(data, "count.x")).toThrow(/パスが見つかりません/);
  });
});

describe("formatExtracted", () => {
  it("文字列はそのまま、それ以外は整形JSON", () => {
    expect(formatExtracted("taro")).toBe("taro");
    expect(formatExtracted(3)).toBe("3");
    expect(formatExtracted({ a: 1 })).toBe('{\n  "a": 1\n}');
    expect(formatExtracted(null)).toBe("null");
  });
});

describe("jsonDepth", () => {
  it("スカラーは0、空のコンテナは1", () => {
    expect(jsonDepth(42)).toBe(0);
    expect(jsonDepth("x")).toBe(0);
    expect(jsonDepth(null)).toBe(0);
    expect(jsonDepth({})).toBe(1);
    expect(jsonDepth([])).toBe(1);
  });
  it("最大のネスト深さを返す", () => {
    expect(jsonDepth({ a: 1 })).toBe(1);
    expect(jsonDepth({ a: { b: 1 } })).toBe(2);
    expect(jsonDepth([1, [2, [3]]])).toBe(3);
    expect(jsonDepth({ a: [1, { b: 2 }], c: 3 })).toBe(3);
  });
});

describe("topLevelArrayLength", () => {
  it("トップレベル配列の要素数を返す", () => {
    expect(topLevelArrayLength([1, 2, 3])).toBe(3);
    expect(topLevelArrayLength([])).toBe(0);
    expect(topLevelArrayLength([[1, 2], { a: 1 }])).toBe(2);
  });

  it("配列以外はエラーになる", () => {
    expect(() => topLevelArrayLength({ a: 1 })).toThrow(/トップレベルが配列ではない/);
    expect(() => topLevelArrayLength("abc")).toThrow(/トップレベルが配列ではない/);
    expect(() => topLevelArrayLength(42)).toThrow(/トップレベルが配列ではない/);
    expect(() => topLevelArrayLength(null)).toThrow(/トップレベルが配列ではない/);
  });
});

describe("topLevelStringLength", () => {
  it("トップレベル文字列のコードポイント数を返す", () => {
    expect(topLevelStringLength("hello")).toBe(5);
    expect(topLevelStringLength("")).toBe(0);
    expect(topLevelStringLength("🍎🍊a")).toBe(3);
  });
  it("文字列以外はエラーになる", () => {
    expect(() => topLevelStringLength([1, 2])).toThrow(/トップレベルが文字列ではない/);
    expect(() => topLevelStringLength({ a: 1 })).toThrow(/トップレベルが文字列ではない/);
    expect(() => topLevelStringLength(42)).toThrow(/トップレベルが文字列ではない/);
    expect(() => topLevelStringLength(null)).toThrow(/トップレベルが文字列ではない/);
  });
});

describe("topLevelType", () => {
  it("トップレベルの型名を返す", () => {
    expect(topLevelType({ a: 1 })).toBe("object");
    expect(topLevelType([1, 2])).toBe("array");
    expect(topLevelType("abc")).toBe("string");
    expect(topLevelType(42)).toBe("number");
    expect(topLevelType(true)).toBe("boolean");
    expect(topLevelType(false)).toBe("boolean");
    expect(topLevelType(null)).toBe("null");
  });

  it("JSONにない型はエラーになる", () => {
    expect(() => topLevelType(undefined)).toThrow(/想定外の型/);
    expect(() => topLevelType(() => 1)).toThrow(/想定外の型/);
  });
});

describe("topLevelCount", () => {
  it("オブジェクトのキー数を返す", () => {
    expect(topLevelCount({ name: "taro", age: 20 })).toBe(2);
    expect(topLevelCount({})).toBe(0);
  });

  it("配列の要素数を返す", () => {
    expect(topLevelCount([1, 2, 3])).toBe(3);
    expect(topLevelCount([])).toBe(0);
  });

  it("スカラーはエラー", () => {
    expect(() => topLevelCount("text")).toThrow(/件数を表示できません/);
    expect(() => topLevelCount(42)).toThrow(/件数を表示できません/);
    expect(() => topLevelCount(null)).toThrow(/件数を表示できません/);
    expect(() => topLevelCount(true)).toThrow(/件数を表示できません/);
  });
});

describe("topLevelValues", () => {
  it("オブジェクトの値をキー出現順に返す", () => {
    expect(topLevelValues({ name: "taro", age: 20 })).toEqual(["taro", 20]);
    expect(topLevelValues({})).toEqual([]);
  });

  it("配列の要素を返す", () => {
    expect(topLevelValues([1, "a", null])).toEqual([1, "a", null]);
    expect(topLevelValues([])).toEqual([]);
  });

  it("スカラーはエラー", () => {
    expect(() => topLevelValues("text")).toThrow(/値を一覧できません/);
    expect(() => topLevelValues(42)).toThrow(/値を一覧できません/);
    expect(() => topLevelValues(null)).toThrow(/値を一覧できません/);
  });
});

describe("formatValueLine", () => {
  it("文字列はそのまま、それ以外は1行JSONで返す", () => {
    expect(formatValueLine("taro")).toBe("taro");
    expect(formatValueLine(20)).toBe("20");
    expect(formatValueLine(null)).toBe("null");
    expect(formatValueLine({ b: 1, a: [2] })).toBe('{"b":1,"a":[2]}');
  });

  it("sortKeys 指定時はキーを昇順に並べ替える", () => {
    expect(formatValueLine({ b: 1, a: 2 }, { sortKeys: true })).toBe('{"a":2,"b":1}');
  });
});

describe("topLevelLiteralCount", () => {
  it("オブジェクトの値のうち真偽値・nullの個数を数える", () => {
    expect(topLevelLiteralCount({ a: true, b: false, c: null, d: 1, e: "x" })).toBe(3);
    expect(topLevelLiteralCount({})).toBe(0);
    expect(topLevelLiteralCount({ a: 1 })).toBe(0);
  });
  it("配列の要素のうち真偽値・nullの個数を数える", () => {
    expect(topLevelLiteralCount([true, null, 0, "", false])).toBe(3);
    expect(topLevelLiteralCount([])).toBe(0);
  });
  it("ネストしたオブジェクト／配列の中は数えない", () => {
    expect(topLevelLiteralCount({ a: { b: true }, c: [null] })).toBe(0);
    expect(topLevelLiteralCount([[true], null])).toBe(1);
  });
  it("スカラーはエラー", () => {
    expect(() => topLevelLiteralCount(true)).toThrow(/真偽値・nullの個数を表示できません/);
    expect(() => topLevelLiteralCount(null)).toThrow(/真偽値・nullの個数を表示できません/);
    expect(() => topLevelLiteralCount("text")).toThrow(/真偽値・nullの個数を表示できません/);
    expect(() => topLevelLiteralCount(42)).toThrow(/真偽値・nullの個数を表示できません/);
  });
});
