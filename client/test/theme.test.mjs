import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const bootstrap = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function initialTheme(saved, systemDark, blocked = false) {
  const dataset = {};
  runInNewContext(bootstrap, {
    document: { documentElement: { dataset } },
    window: { matchMedia: () => ({ matches: systemDark }) },
    localStorage: { getItem: () => {
      if (blocked) throw new Error("Storage unavailable");
      return saved;
    } },
  });
  return dataset.theme;
}

test("theme follows the OS on first visit, and handles blocked storage", () => {
  assert.equal(initialTheme(null, true), "dark");
  assert.equal(initialTheme(null, false), "light");
  assert.equal(initialTheme(null, true, true), "dark");
  assert.equal(initialTheme("invalid", false), "light");
});

test("saved light/dark choice overrides the OS", () => {
  assert.equal(initialTheme("dark", false), "dark");
  assert.equal(initialTheme("light", true), "light");
});

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
const readColors = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})/gi)].map(([, key, value]) => [key, value]));
const light = readColors(css.match(/@theme static\s*\{([^}]+)\}/)[1]);
const dark = { ...light, ...readColors(css.match(/:root\[data-theme="dark"\]\s*\{([^}]+)\}/)[1]) };
function luminance(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function contrast(a, b) {
  const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
}
for (const [mode, colors] of Object.entries({ light, dark })) {
  test(mode + " theme text and key controls meet contrast targets", () => {
    const pairs = [
      ...["paper", "canvas", "surface"].flatMap((bg) =>
        ["ink", "muted", "brand-400", "positive", "danger"].map((fg) => [fg, bg, 4.5])),
      ["action-text", "action", 4.5],
      ["action-text", "action-hover", 4.5],
      ["positive-on", "positive", 4.5],
      ["control", "paper", 3],
      ["control", "canvas", 3],
      ["control", "surface", 3],
    ];
    for (const [fg, bg, target] of pairs) {
      const ratio = contrast(colors["color-" + fg], colors["color-" + bg]);
      assert.ok(ratio >= target, fg + " on " + bg + ": " + ratio.toFixed(2) + " < " + target);
    }
  });
}
