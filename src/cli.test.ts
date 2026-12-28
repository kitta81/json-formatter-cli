import { describe, expect, it } from "vitest";
import { parseArgs } from "./cli.js";

describe("parseArgs", () => {
  it("引数なしは既定値（標準入力・インデント2）", () => {
    expect(parseArgs([])).toEqual({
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
    });
  });
  it("ファイルとオプションを解釈する", () => {
    const options = parseArgs(["--compact", "--sort-keys", "data.json"]);
    expect(options.compact).toBe(true);
    expect(options.sortKeys).toBe(true);
    expect(options.file).toBe("data.json");
    expect(parseArgs(["-"]).file).toBe("-");
    expect(parseArgs(["-c"]).compact).toBe(true);
    // --minify は --compact の別名
    expect(parseArgs(["--minify"]).compact).toBe(true);
    expect(parseArgs(["--minify", "--sort-keys", "data.json"]).sortKeys).toBe(true);
  });
  it("--check / --keys / --get を解釈する", () => {
    expect(parseArgs(["--check"]).check).toBe(true);
    expect(parseArgs(["--keys"]).keys).toBe(true);
    expect(parseArgs(["--get", "user.name"]).getPath).toBe("user.name");
    expect(parseArgs(["--depth"]).depth).toBe(true);
    expect(parseArgs(["--length"]).length).toBe(true);
    expect(parseArgs(["--strlen"]).strlen).toBe(true);
    expect(parseArgs(["--type"]).type).toBe(true);
    expect(parseArgs(["--count"]).count).toBe(true);
    expect(parseArgs(["--values"]).values).toBe(true);
    expect(parseArgs(["--literals"]).literals).toBe(true);
  });
  it("--indent を解釈する", () => {
    expect(parseArgs(["--indent", "4"]).indent).toBe(4);
    expect(parseArgs(["--indent", "0"]).indent).toBe(0);
  });
  it("-o / --output で出力先ファイルを指定できる", () => {
    expect(parseArgs(["-o", "out.json"]).outputFile).toBe("out.json");
    expect(parseArgs(["--output", "out.json", "data.json"]).outputFile).toBe("out.json");
    expect(parseArgs(["--output", "out.json", "data.json"]).file).toBe("data.json");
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
    expect(() => parseArgs(["--depth", "--check"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--depth", "--get", "a"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--length", "--keys"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--length", "--check"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--type", "--keys"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--type", "--get", "a"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--count", "--keys"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--count", "--length"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--values", "--keys"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--values", "--count"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--literals", "--count"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--literals", "--get", "a"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--strlen", "--length"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["--strlen", "--get", "a"])).toThrow(/同時に指定できません/);
    expect(() => parseArgs(["-o"])).toThrow(/出力先ファイルが必要/);
    expect(() => parseArgs(["-o", "--compact"])).toThrow(/出力先ファイルが必要/);
    expect(() => parseArgs(["-o", "a.json", "--output", "b.json"])).toThrow(/1つだけ/);
  });
});
