import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import React from "react";
import type { CostReport } from "@meterline/shared";

const here = dirname(fileURLToPath(import.meta.url));

const FONT_DIR = join(here, "..", "assets");

function loadFont(file: string): ArrayBuffer {
  const buf = readFileSync(join(FONT_DIR, file));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

const fonts = [
  { name: "Inter", data: loadFont("Inter-Regular.ttf"), weight: 400 as const, style: "normal" as const },
  { name: "Inter", data: loadFont("Inter-Bold.ttf"), weight: 700 as const, style: "normal" as const },
];

function fmtUsd(n: number): string {
  return n >= 1000
    ? `$${(n / 1000).toFixed(1)}k`
    : `$${Math.round(n).toLocaleString()}`;
}

/** 1200x630 dynamic OG image showing the savings figure. */
export async function renderOgImage(report: CostReport): Promise<Buffer> {
  const savings = report.totals.savingsMonthly;
  const annual = report.totals.savingsAnnual;
  const pct = Math.round(report.totals.savingsPct);
  const current = report.totals.currentMonthly;

  const element = React.createElement(
    "div",
    {
      style: {
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px",
        background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #312e81 100%)",
        color: "#f8fafc",
        fontFamily: "Inter",
      },
    },
    React.createElement(
      "div",
      { style: { display: "flex", alignItems: "center", gap: "16px" } },
      React.createElement(
        "div",
        {
          style: {
            width: "56px",
            height: "56px",
            borderRadius: "14px",
            background: "#6366f1",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "30px",
            fontWeight: 700,
          },
        },
        "M",
      ),
      React.createElement(
        "div",
        { style: { fontSize: "34px", fontWeight: 700, letterSpacing: "-0.5px" } },
        "Meterline — LLM Cost Optimizer",
      ),
    ),
    React.createElement(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "24px" } },
      React.createElement(
        "div",
        { style: { fontSize: "88px", fontWeight: 700, letterSpacing: "-2px", lineHeight: 1 } },
        `${fmtUsd(savings)}/mo`,
      ),
      React.createElement(
        "div",
        { style: { fontSize: "34px", color: "#c7d2fe", lineHeight: 1.3 } },
        `in reachable savings — ${pct}% off a ${fmtUsd(current)}/mo LLM bill (${fmtUsd(annual)}/yr)`,
      ),
    ),
    React.createElement(
      "div",
      { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end" } },
      React.createElement(
        "div",
        { style: { fontSize: "26px", color: "#94a3b8" } },
        "Free tool · no login · 2 minutes",
      ),
      React.createElement(
        "div",
        { style: { fontSize: "26px", color: "#a5b4fc", fontWeight: 700 } },
        "meterline.app",
      ),
    ),
  );

  const svg = await satori(element, { width: 1200, height: 630, fonts });
  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } });
  return Buffer.from(resvg.render().asPng());
}
