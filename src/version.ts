import { readFileSync } from "node:fs";

/**
 * package.json の version を返す。
 * package.json は src/ からも dist/ からも1つ上の階層にある。
 * release-please が上げる version をそのまま表示し、固定文字列とのずれを防ぐ。
 * 通常実行時にファイルI/Oを発生させないよう、--version のときだけ呼ぶ遅延評価にする。
 */
export function getVersion(): string {
  const pkg = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf-8"),
  ) as { version: string };
  return pkg.version;
}
