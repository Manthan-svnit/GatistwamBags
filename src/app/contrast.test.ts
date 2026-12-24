import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

interface ContrastCheck {
  fg: string;
  bg: string;
  minRatio: number;
  label: string;
}

// Allow-listed exception:
// - whatsapp (#25D366) with #FFFFFF icon is the official WhatsApp brand colour;
//   the floating button renders an accessible label via aria-label.
const ALLOW_LISTED_EXCEPTIONS = [
  { fg: "#FFFFFF", bg: "whatsapp", reason: "Official WhatsApp brand colour with accessible name" },
];

function parseRootHexTokens(css: string): Record<string, string> {
  const rootMatch = css.match(/:root\s*\{([^}]*)\}/);
  if (!rootMatch) {
    throw new Error("Could not find :root block in src/app/globals.css");
  }

  const tokens: Record<string, string> = {};
  for (const match of rootMatch[1].matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens[match[1]] = match[2].toUpperCase();
  }
  return tokens;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (channel: number) =>
    channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const CONTRAST_CHECKS: ContrastCheck[] = [
  { fg: "foreground", bg: "background", minRatio: 4.5, label: "foreground on background" },
  { fg: "card-foreground", bg: "card", minRatio: 4.5, label: "card-foreground on card" },
  { fg: "primary-foreground", bg: "primary", minRatio: 4.5, label: "primary-foreground on primary" },
  {
    fg: "secondary-foreground",
    bg: "secondary",
    minRatio: 4.5,
    label: "secondary-foreground on secondary",
  },
  { fg: "muted-foreground", bg: "background", minRatio: 4.5, label: "muted-foreground on background" },
  { fg: "muted-foreground", bg: "muted", minRatio: 4.5, label: "muted-foreground on muted" },
  { fg: "muted-foreground", bg: "card-tint", minRatio: 4.5, label: "muted-foreground on card-tint" },
  { fg: "accent-foreground", bg: "accent", minRatio: 4.5, label: "accent-foreground on accent" },
  { fg: "brand-foreground", bg: "brand", minRatio: 4.5, label: "brand-foreground on brand" },
  { fg: "brand", bg: "background", minRatio: 4.5, label: "brand on background" },
  { fg: "brand", bg: "card-tint", minRatio: 4.5, label: "brand on card-tint" },
  { fg: "brand", bg: "card", minRatio: 4.5, label: "brand on card" },
  { fg: "brand", bg: "brand-soft", minRatio: 4.5, label: "brand on brand-soft" },
  { fg: "primary", bg: "background", minRatio: 4.5, label: "primary on background" },
  { fg: "primary", bg: "card-tint", minRatio: 4.5, label: "primary on card-tint" },
  { fg: "primary", bg: "brand-soft", minRatio: 4.5, label: "primary on brand-soft" },
  { fg: "success", bg: "background", minRatio: 4.5, label: "success on background" },
  { fg: "success", bg: "card-tint", minRatio: 4.5, label: "success on card-tint" },
  { fg: "destructive", bg: "background", minRatio: 4.5, label: "destructive on background" },
  { fg: "#FFFFFF", bg: "destructive", minRatio: 4.5, label: "white on destructive" },
  { fg: "ring", bg: "background", minRatio: 3, label: "ring on background (non-text)" },
  { fg: "input", bg: "background", minRatio: 3, label: "input on background (non-text)" },
];

describe("globals.css WCAG contrast", () => {
  it("meets contrast ratios for all required token pairs", () => {
    const cssPath = path.resolve(import.meta.dirname, "globals.css");
    const css = fs.readFileSync(cssPath, "utf8");
    const tokens = parseRootHexTokens(css);

    expect(ALLOW_LISTED_EXCEPTIONS[0].bg).toBe("whatsapp");
    expect(tokens.whatsapp).toBe("#25D366");

    const failures: string[] = [];

    for (const check of CONTRAST_CHECKS) {
      const fgHex = check.fg.startsWith("#") ? check.fg : tokens[check.fg];
      const bgHex = check.bg.startsWith("#") ? check.bg : tokens[check.bg];

      if (!fgHex || !bgHex) {
        failures.push(`${check.label}: missing token (${check.fg}=${fgHex}, ${check.bg}=${bgHex})`);
        continue;
      }

      const ratio = contrastRatio(fgHex, bgHex);
      if (ratio < check.minRatio) {
        failures.push(
          `${check.label}: ${fgHex} on ${bgHex} = ${ratio.toFixed(2)}:1 (expected >= ${check.minRatio}:1)`,
        );
      }
    }

    expect(failures, `Contrast failures:\n${failures.join("\n")}`).toEqual([]);
  });
});
