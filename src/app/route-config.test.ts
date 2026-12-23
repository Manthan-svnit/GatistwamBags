import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const appDir = path.resolve(import.meta.dirname);
const forbiddenPattern = /^\s*export\s+(const|let|var)\s+(dynamic|dynamicParams|revalidate|fetchCache)\b/;

function collectAppFiles(dir: string, out: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectAppFiles(fullPath, out);
    } else if (
      entry.isFile() &&
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
      !entry.name.includes(".test.")
    ) {
      out.push(fullPath);
    }
  }
}

describe("Next.js Cache Components route segment config", () => {
  it("contains no legacy route segment config exports in src/app", () => {
    const files: string[] = [];
    collectAppFiles(appDir, files);

    expect(files.length).toBeGreaterThanOrEqual(10);

    const offenses: string[] = [];
    for (const file of files) {
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      const rel = path.relative(appDir, file).replace(/\\/g, "/");
      for (let i = 0; i < lines.length; i += 1) {
        if (forbiddenPattern.test(lines[i])) {
          offenses.push(`${rel}:${i + 1}: ${lines[i].trim()}`);
        }
      }
    }

    expect(
      offenses,
      `Legacy route segment config is not allowed with Cache Components. Remove it.\n${offenses.join("\n")}`,
    ).toEqual([]);
  });
});
