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

/** Branded, dynamic 1200x630 social preview. */
export async function renderOgImage(report: CostReport): Promise<Buffer> {
  const h = React.createElement;
  const savings = report.totals.savingsMonthly;
  const current = report.totals.currentMonthly;
  const optimized = report.totals.optimizedMonthly;
  const pct = Math.round(report.totals.savingsPct);
  const ratio = current > 0 ? Math.max(0, Math.min(1, optimized / current)) : 0;
  const logo = h("svg", {width: 44, height: 44, viewBox: "0 0 24 24", fill: "none", stroke: "#ff3c64", strokeWidth: 2, strokeLinecap: "round"}, h("path", {d: "M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"}));
  const bar = (label: string, value: number, fraction: number, color: string) =>
    h("div", {style:{display:"flex",flexDirection:"column",gap:10}},
      h("div",{style:{display:"flex",justifyContent:"space-between",fontSize:24}},label,fmtUsd(value)),
      h("div",{style:{display:"flex",height:18,background:"#e4e8df",borderRadius:9}},
        h("div",{style:{width:Math.round(fraction*100)+"%",height:18,background:color,borderRadius:9}})));
  const element = h("div",{style:{width:1200,height:630,display:"flex",flexDirection:"column",padding:48,background:"#fafaf2",color:"#103b46",fontFamily:"Inter",justifyContent:"space-between"}},
    h("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between"}},
      h("div",{style:{display:"flex",alignItems:"center",gap:12,fontSize:34,fontWeight:700}},logo,"Calibrate"),
      h("div",{style:{display:"flex",fontSize:20,color:"#536567"}},"LLM COST REPORT")),
    h("div",{style:{display:"flex",alignItems:"center",gap:40}},
      h("div",{style:{display:"flex",flexDirection:"column",width:540,gap:12}},
        h("div",{style:{fontSize:24,color:"#2366b9",fontWeight:700}},"BIG IDEAS. SMALLER AI BILLS."),
        h("div",{style:{fontSize:82,fontWeight:700,letterSpacing:-3,color:"#276440"}},fmtUsd(savings)+"/mo"),
        h("div",{style:{fontSize:30}},"Estimated monthly savings"),
        h("div",{style:{fontSize:24,color:"#536567"}},fmtUsd(report.totals.savingsAnnual)+" potential savings per year")),
      h("div",{style:{display:"flex",flexDirection:"column",width:524,background:"#ffffff",border:"1px solid #dce0d6",borderRadius:24,padding:30,gap:24}},
        h("div",{style:{display:"flex",fontSize:36,fontWeight:700,color:"#276440"}},pct+"% estimated reduction"),
        bar("Current spend",current,1,"#103b46"),
        bar("Optimized spend",optimized,ratio,"#ff3c64"))),
    h("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",borderTop:"1px solid #dce0d6",paddingTop:22}},
      h("div",{style:{fontSize:23,color:"#536567"}},"Free analysis · No login required"),
      h("div",{style:{display:"flex",background:"#103b46",color:"#ffffff",borderRadius:40,padding:"16px 28px",fontSize:24,fontWeight:700}},"Explore the report →")));
  const svg = await satori(element, { width: 1200, height: 630, fonts });
  return Buffer.from(new Resvg(svg, {fitTo:{mode:"width",value:1200}}).render().asPng());
}
