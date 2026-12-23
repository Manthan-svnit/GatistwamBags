import fs from "node:fs";
import path from "node:path";

const ROOTS = ["src", "scripts"];
const EXTENSIONS = new Set([".ts", ".tsx", ".mjs"]);
const SKIP_DIRS = new Set(["node_modules", ".next"]);
const TOKEN = "TODO(" + "client)";

function walk(dir, files) {
  if (!fs.existsSync(dir)) return;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), files);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (!EXTENSIONS.has(ext)) continue;
      if (entry.name.includes(".test.")) continue;
      files.push(path.join(dir, entry.name));
    }
  }
}

const files = [];
for (const root of ROOTS) {
  walk(path.resolve(process.cwd(), root), files);
}

files.sort();

let total = 0;
for (const file of files) {
  const rel = path.relative(process.cwd(), file).replace(/\\/g, "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].includes(TOKEN)) {
      total += 1;
      console.log(`${rel}:${i + 1}: ${lines[i].trim()}`);
    }
  }
}

console.log(`Total ${TOKEN} occurrences: ${total}`);
