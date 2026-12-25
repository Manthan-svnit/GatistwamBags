import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const appDir = path.resolve(import.meta.dirname);
const forbiddenPattern = /^\s*export\s+(const|let|var)\s+(dynamic|dynamicParams|revalidate|fetchCache)\b/;
// Cache Components is disabled for Cloudflare Workers OpenNext; only layout.tsx and sitemap.ts
// intentionally opt into dynamic = "force-dynamic".
const allowedDynamicFiles = new Set(["layout.tsx", "sitemap.ts"]);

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

describe("Next.js route segment config", () => {
  it("only allows dynamic = 'force-dynamic' in layout.tsx and sitemap.ts", () => {
    const files: string[] = [];
    collectAppFiles(appDir, files);

    expect(files.length).toBeGreaterThanOrEqual(10);

    const offenses: string[] = [];
    for (const file of files) {
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      const rel = path.relative(appDir, file).replace(/\\/g, "/");
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (forbiddenPattern.test(line)) {
          if (
            allowedDynamicFiles.has(rel) &&
            /^\s*export\s+const\s+dynamic\s*=\s*["']force-dynamic["'];?\s*$/.test(line)
          ) {
            continue;
          }
          offenses.push(`${rel}:${i + 1}: ${line.trim()}`);
        }
      }
    }

    expect(
      offenses,
      `Unexpected route segment config export(s) found.\n${offenses.join("\n")}`,
    ).toEqual([]);
  });
});
