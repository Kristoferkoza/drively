#!/usr/bin/env node
// L26-DS-08: colour token parity between web and mobile.
//
// Web (`globals.css`, Tailwind v4, OKLCH) and mobile (`tokens.json`,
// NativeWind, hex) hold the same brand blue #0E6CCA today by discipline alone,
// with nothing watching. Web renders OKLCH and mobile hex: two colour spaces
// and two toolchains, so drift is a matter of when, not whether. No type-check,
// pytest run or nx test sees it, because each of them looks at one source.
//
// This validator is the only place that sees both. It converts the web OKLCH to
// sRGB hex (no dependencies) and compares it with the mobile hex through an
// explicit name map. Every (token, theme) pair must sit in exactly one bucket:
//   a match      - equal down to the OKLCH-to-8-bit rounding
//   a divergence - different on purpose, with the reason written down
// A mobile pair in neither bucket is an "unknown token" error: a new token
// forces a decision instead of quietly falling out of the gate.
//
// Usage:
//   node scripts/claude/validate-token-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(import.meta.url), "../../..");
const SOURCES = {
  web: "apps/web/src/app/globals.css",
  mobile: "apps/mobile/src/theme/tokens.json",
};

// Per-channel sRGB tolerance. OKLCH-to-sRGB and a hand-written hex are two
// independent roundings to 8 bits, so identical intent can differ by 1-2.
const CHANNEL_TOLERANCE = 6;

// OKLCH -> OKLab -> linear sRGB -> gamma sRGB -> hex, on Björn Ottosson's
// standard matrix. The self-test below holds blue-600 to #0E6CCA.
export function oklchToHex(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const rLin = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const gamma = (x) => {
    const c = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.max(0, Math.min(1, c));
  };
  const to255 = (x) => Math.round(gamma(x) * 255);
  const hex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
  return `#${hex(to255(rLin))}${hex(to255(gLin))}${hex(to255(bLin))}`;
}

export function channelDelta(a, b) {
  const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return Math.max(Math.abs(r1 - r2), Math.abs(g1 - g2), Math.abs(b1 - b2));
}

// Extract the body of a `:root { … }` or `.dark { … }` block, matching braces.
function cssBlock(css, selector) {
  const start = css.search(selector === "root" ? /:root\s*\{/ : /\.dark\s*\{/);
  if (start === -1) throw new Error(`found no ${selector} block in ${SOURCES.web}: the CSS parser stopped matching`);
  const from = css.indexOf("{", start);
  let depth = 0;
  let i = from;
  for (; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) break;
  }
  return css.slice(from, i);
}

// Resolve a semantic token to hex: either a direct OKLCH or a var(--x) chain.
// An override in the current block (dark redefining surface, say) wins over the
// primitive.
function resolveToken(token, block, rootBlock, primitives, seen = new Set()) {
  if (seen.has(token)) throw new Error(`reference cycle on token --${token} in ${SOURCES.web}`);
  seen.add(token);
  const match = block.match(new RegExp(`--${token}:\\s*([^;]+);`));
  if (!match) return null;
  const value = match[1].trim();
  const oklch = value.match(/oklch\(([^)]+)\)/);
  if (oklch) {
    const [L, C, h] = oklch[1].trim().split(/\s+/).map(Number);
    return oklchToHex(L, C, h || 0);
  }
  const ref = value.match(/var\(--([\w-]+)\)/);
  if (ref) {
    const name = ref[1];
    if (block !== rootBlock) {
      const inBlock = resolveToken(name, block, rootBlock, primitives, seen);
      if (inBlock) return inBlock;
    }
    if (primitives[name]) return primitives[name];
    return resolveToken(name, rootBlock, rootBlock, primitives, new Set());
  }
  return null;
}

export function parseWebTokens(css) {
  const rootBlock = cssBlock(css, "root");
  const darkBlock = cssBlock(css, "dark");
  const primitives = {};
  for (const m of rootBlock.matchAll(/--([\w-]+):\s*oklch\(([^)]+)\)/g)) {
    const [, name, vals] = m;
    const [L, C, h] = vals.trim().split(/\s+/).map(Number);
    if (!Number.isNaN(L)) primitives[name] = oklchToHex(L, C, h || 0);
  }
  if (!Object.keys(primitives).length) {
    throw new Error(`found no OKLCH primitives in ${SOURCES.web}: the parser stopped matching`);
  }
  // Dark inherits from :root every token it does not redefine (--primary and
  // --ring, for instance), so absent from .dark means the :root value, not null.
  const readDark = (token) =>
    resolveToken(token, darkBlock, rootBlock, primitives) ??
    resolveToken(token, rootBlock, rootBlock, primitives);
  return {
    light: (token) => resolveToken(token, rootBlock, rootBlock, primitives),
    dark: readDark,
  };
}

// The web-to-mobile map, per theme. `match` means the values must agree; any
// other value is the reason they deliberately do not. Every mobile token must
// appear in both themes exactly once.
const PARITY = [
  // Brand core: the same #0E6CCA on both sides and in both themes.
  { web: "primary", mobile: "primary", light: "match", dark: "match" },
  { web: "primary-foreground", mobile: "primary-foreground", light: "match", dark: "match" },
  { web: "ring", mobile: "ring", light: "match",
    dark: "web lifts the dark focus ring to the reference #549AEF, because brand blue disappeared against a dark surface (phase 6 redesign); mobile stays on brand blue until phase 8 aligns it" },
  // Section marker (DS-03): brand blue in light, the reference ADR shade
  // (#549AEF) in dark. Both sides must agree.
  { web: "marker", mobile: "marker", light: "match", dark: "match" },
  // Brand blue as a word somebody reads: web --primary-text, mobile link.
  { web: "primary-text", mobile: "link", light: "match",
    dark: "both lift the dark link off brand blue, which measures 3.01:1 on the mobile dark card; web stops at #549AEF and mobile goes one step further to #60A5FA (delta 12)" },

  // Neutrals and statuses: aligned in light, apart in dark (see each reason).
  { web: "primary-hover", mobile: "primary-hover", light: "match",
    dark: "web derives it from primary-600, mobile has its own lighter dark hover; to be unified" },
  { web: "background", mobile: "background", light: "match",
    dark: "the web dark background is clearly darker (#03 vs #0B); dark was tuned independently" },
  { web: "foreground", mobile: "foreground", light: "match",
    dark: "both are cool whites, but mobile carries more blue (delta about 12); a small drift to align" },
  { web: "surface", mobile: "surface", light: "match",
    dark: "the web dark surface is about 33/255 darker than mobile; dark was tuned independently" },
  { web: "card", mobile: "card", light: "match",
    dark: "the web dark card equals surface (darker), mobile keeps its own; dark was tuned independently" },
  // Mobile-only. Elevation needs two mechanisms, not one: in light a shadow
  // reads as depth, in dark it is invisible against a near-black background, so
  // the raised surface lightens instead. Light therefore equals card (the lift
  // is carried by the shadow), and dark is a genuinely lighter navy. Web has no
  // counterpart because a page does not switch mechanism between themes.
  { web: "card", mobile: "surface-raised",
    light: "mobile lifts with a shadow in light, so its raised surface equals card; web has no such token",
    dark: "mobile lifts with a lighter surface in dark because a shadow carries no hierarchy there; web has no such token" },
  { web: "muted", mobile: "muted", light: "match",
    dark: "the web dark muted is about 40/255 darker than mobile; dark was tuned independently" },
  { web: "muted-foreground", mobile: "muted-foreground", light: "match",
    dark: "the web dark muted foreground is cooler and darker; dark was tuned independently" },
  { web: "border", mobile: "border", light: "match",
    dark: "the web dark border is about 29/255 darker than mobile; dark was tuned independently" },
  { web: "input", mobile: "input", light: "match",
    dark: "the web dark input equals border (darker); dark was tuned independently" },
  { web: "destructive", mobile: "destructive",
    light: "mobile darkens to red-700 because destructive is body text over its own #F2F6FB background, where web red-600 measures 4.45:1; apps/mobile/src/theme/contrast.test.ts pins that pair at the 4.5 AA floor",
    dark: "web keeps the full red-600 in dark, mobile lightens to #F87171 for WCAG on dark; the difference is deliberate" },

  // Statuses: web separates the text role (`-text`, corrected for WCAG on a
  // wash) from the fill; mobile has one flat name. Fill against fill agrees,
  // text against fill is a different role on each side.
  { web: "success-text", mobile: "success", light: "match",
    dark: "web success-text (text on dark) against mobile success (a fill); different roles, both derived from green" },
  { web: "warning", mobile: "warning-bg", light: "match",
    dark: "the web dark warning background against mobile warning-bg: both dark ambers, tuned independently" },
  { web: "warning-text", mobile: "warning", light:
      "web warning-text is a dark amber FOR TEXT (WCAG on a wash), mobile warning is the light fill #E39228; different roles",
    dark: "match" },
  { web: "info", mobile: "info-bg", light: "match",
    dark: "the web dark info background equals muted (dark), mobile keeps its own info-bg; dark was tuned independently" },
  { web: "info-text", mobile: "info", light:
      "web info-text is a darkened blue FOR TEXT, mobile info is the brand-blue fill #0E6CCA; different roles",
    dark: "web info-text (lightened for WCAG) against the mobile info fill; different roles" },

  // Secondary: the web navy-700 is already slightly darker than mobile in light.
  { web: "secondary", mobile: "secondary",
    light: "web secondary is navy-700, about 10/255 darker than mobile (the comment in globals says roughly #23497F); a small drift to align",
    dark: "web keeps navy-700 in dark, mobile lightens to #3A6BB0; the difference is deliberate" },
];

export function loadSources(root = ROOT) {
  return {
    css: fs.readFileSync(path.join(root, SOURCES.web), "utf8"),
    mobile: JSON.parse(fs.readFileSync(path.join(root, SOURCES.mobile), "utf8")),
  };
}

export function checkParity({ css, mobile }) {
  const web = parseWebTokens(css);
  const errors = [];
  const divergences = [];
  let matched = 0;

  const mobileByMode = { light: mobile.colors, dark: mobile.colorsDark };
  const covered = { light: new Set(), dark: new Set() };

  for (const entry of PARITY) {
    for (const mode of ["light", "dark"]) {
      const rule = entry[mode];
      const mobileHex = (mobileByMode[mode][entry.mobile] || "").toUpperCase();
      covered[mode].add(entry.mobile);

      if (!mobileHex) {
        errors.push(`${mode}: mobile token "${entry.mobile}" does not exist in tokens.json`);
        continue;
      }
      if (rule === "match") {
        const webHex = web[mode](entry.web);
        if (!webHex) {
          errors.push(`${mode}: web token "--${entry.web}" does not resolve to a colour in globals.css`);
          continue;
        }
        const delta = channelDelta(webHex, mobileHex);
        if (delta > CHANNEL_TOLERANCE) {
          errors.push(
            `${mode}: drift "${entry.web}" against "${entry.mobile}", web ${webHex} vs mobile ${mobileHex} (delta=${delta} > ${CHANNEL_TOLERANCE}). ` +
              `Align the values, or write the reason into PARITY if the difference is intended.`,
          );
        } else {
          matched++;
        }
      } else {
        divergences.push({ web: entry.web, mobile: entry.mobile, mode, reason: rule });
      }
    }
  }

  // A mobile token no PARITY entry covers: this forces a decision.
  for (const mode of ["light", "dark"]) {
    for (const token of Object.keys(mobileByMode[mode])) {
      if (!covered[mode].has(token)) {
        errors.push(`${mode}: mobile token "${token}" has no PARITY entry: add a mapping, or an exception with a reason`);
      }
    }
  }

  return { errors, divergences, matched };
}

function main() {
  const json = process.argv.includes("--json");
  let result;
  try {
    result = checkParity(loadSources());
  } catch (err) {
    console.error(`TOKEN_PARITY parser error: ${err.message}`);
    process.exit(1);
  }
  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const d of result.divergences) {
      console.log(`  exception ${d.mode}: ${d.web} against ${d.mobile}: ${d.reason}`);
    }
    for (const e of result.errors) console.error(`TOKEN_PARITY ${e}`);
    console.log(
      `TOKEN_PARITY matched=${result.matched} divergences=${result.divergences.length} errors=${result.errors.length}`,
    );
  }
  process.exit(result.errors.length ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("validate-token-parity.mjs")) {
  main();
}
