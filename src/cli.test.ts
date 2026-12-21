import { describe, expect, it } from "vitest";
import { parseArgs } from "./cli.js";

describe("parseArgs", () => {
  it("引数なしは既定値（標準入力・インデント2）", () => {
    expect(parseArgs([])).toEqual({
      check: false,
      keys: false,
      getPath: undefined,
      indent: 2,
      compact: false,
      sortKeys: false,
      file: undefined,
    });
  });
  it("ファイルとオプションを解釈する", () => {
    const options = parseArgs(["--compact", "--sort-keys", "data.json"]);
    expect(options.compact).toBe(true);
    expect(options.sortKeys).toBe(true);
    expect(options.file).toBe("data.json");
    expect(parseArgs(["-"]).file).toBe("-");
    expect(parseArgs(["-c"]).compact).toBe(true);
  });
  it("--check / --keys / --get を解釈する", () => {
    expect(parseArgs(["--check"]).check).toBe(true);
    expect(parseArgs(["--keys"]).keys).toBe(true);
    expect(parseArgs(["--get", "user.name"]).getPath).toBe("user.name");
  });
  it("--indent を解釈する", () => {
    expect(parseArgs(["--indent", "4"]).indent).toBe(4);
    expect(parseArgs(["--indent", "0"]).indent).toBe(0);
  });
  it("不正な指定はエラー", () => {
    expect(() => parseArgs(["--unknown"])).toThrow(/不明なオプション/);
    expect(() => parseArgs(["--get"])).toThrow(/--get にはパスが必要/);
    expect(() => parseArgs(["--indent"])).toThrow(/--indent/);
    expect(() => parseArgs(["--indent", "11"])).toThrow(/--indent/);
    expect(() => parseArgs(["--indent", "x"])).toThrow(/--indent/);
    expect(() => parseArgs(["a.json", "b.json"])).toThrow(/ファイルは1つだけ/);
    expect(() => parseArgs(["--check", "--keys"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--keys", "--get", "a"])).toThrow(/同時に指定できません/);
  });
});
