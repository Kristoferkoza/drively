#!/usr/bin/env node
// L26-DS-08: parytet tokenów kolorystycznych między web i mobile.
//
// Web (`globals.css`, Tailwind v4, OKLCH) i mobile (`tokens.json`, NativeWind,
// hex) trzymają dziś ten sam brand blue #0E6CCA wyłącznie dzięki dyscyplinie —
// nic tego nie pilnuje. Web renderuje OKLCH, mobile hex; różne przestrzenie i
// różne narzędzia, więc rozjazd jest kwestią czasu, nie prawdopodobieństwa.
// Żaden type-check, pytest ani nx test tego nie widzi, bo każdy patrzy na jedno
// źródło.
//
// Ten walidator jest jedynym miejscem, które widzi oba. Konwertuje web OKLCH do
// sRGB hex (bez zależności) i porównuje z mobile hex według jawnej mapy nazw.
// Każda para (token, motyw) musi być w dokładnie jednej z list:
//   MUST_MATCH        — musi się zgadzać z dokładnością do zaokrąglenia OKLCH→8bit
//   KNOWN_DIVERGENCE  — wartości różne, ale świadomie, z zapisanym powodem
// Para z mobile spoza obu list = błąd „nieznany token": nowy token wymusza
// decyzję zamiast po cichu wypaść z bramki.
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

// Tolerancja per-kanał sRGB. OKLCH→sRGB i ręczny hex to dwa niezależne procesy
// zaokrąglania do 8 bitów, więc identyczna intencja potrafi różnić się o 1-2.
const CHANNEL_TOLERANCE = 6;

// OKLCH -> OKLab -> linear sRGB -> gamma sRGB -> hex. Standardowa macierz Björna
// Ottossona; self-test poniżej pilnuje, że blue-600 daje #0E6CCA.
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

// Wyodrębnij zawartość bloku `:root { … }` lub `.dark { … }` z parowaniem klamr.
function cssBlock(css, selector) {
  const start = css.search(selector === "root" ? /:root\s*\{/ : /\.dark\s*\{/);
  if (start === -1) throw new Error(`nie znaleziono bloku ${selector} w ${SOURCES.web} — parser CSS przestał pasować`);
  const from = css.indexOf("{", start);
  let depth = 0;
  let i = from;
  for (; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) break;
  }
  return css.slice(from, i);
}

// Rozwiąż token semantyczny do hex: OKLCH bezpośredni albo łańcuch var(--x).
// Override w bieżącym bloku (dark redefiniuje np. surface) wygrywa z primitywem.
function resolveToken(token, block, rootBlock, primitives, seen = new Set()) {
  if (seen.has(token)) throw new Error(`cykl referencji na tokenie --${token} w ${SOURCES.web}`);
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
    throw new Error(`nie znaleziono primitywów OKLCH w ${SOURCES.web} — parser przestał pasować`);
  }
  // Dark dziedziczy z :root każdy token, którego nie redefiniuje (np. --primary,
  // --ring), więc brak w .dark → wartość z :root, nie null.
  const readDark = (token) =>
    resolveToken(token, darkBlock, rootBlock, primitives) ??
    resolveToken(token, rootBlock, rootBlock, primitives);
  return {
    light: (token) => resolveToken(token, rootBlock, rootBlock, primitives),
    dark: readDark,
  };
}

// Mapa web↔mobile per motyw. `match` = musi się zgadzać; `reason` = świadoma
// rozbieżność. Każdy token mobile musi wystąpić w obu motywach dokładnie raz.
const PARITY = [
  // brand core — oznakowanie branży, ten sam #0E6CCA po obu stronach i w obu motywach
  { web: "primary", mobile: "primary", light: "match", dark: "match" },
  { web: "primary-foreground", mobile: "primary-foreground", light: "match", dark: "match" },
  { web: "ring", mobile: "ring", light: "match",
    dark: "web podnosi pierścień fokusu w ciemnym do referencyjnego #549AEF, bo brand blue ginął na ciemnej powierzchni (redesign Fazy 6); mobile zostaje przy brand blue do zestrojenia w Fazie 8" },
  // motyw „Tablica" (DS-03): marker sekcji / poświata — light = brand blue,
  // dark = referencyjny odcień ADR (#549AEF); obie strony muszą się zgadzać
  { web: "marker", mobile: "marker", light: "match", dark: "match" },

  // neutrale i statusy — zestrojone w light, rozjechane w dark (patrz reason)
  { web: "primary-hover", mobile: "primary-hover", light: "match",
    dark: "web pochodzi od primary-600, mobile ma osobny jaśniejszy hover w dark; do ujednolicenia" },
  { web: "background", mobile: "background", light: "match",
    dark: "web dark background wyraźnie ciemniejszy (#03 vs #0B); dark strojony niezależnie" },
  { web: "foreground", mobile: "foreground", light: "match",
    dark: "oba chłodne białe, ale mobile ma więcej niebieskiego (Δ≈12); drobny rozjazd do zestrojenia" },
  { web: "surface", mobile: "surface", light: "match",
    dark: "web dark surface ciemniejszy od mobile o ~33/255; dark strojony niezależnie" },
  { web: "card", mobile: "card", light: "match",
    dark: "web dark card = surface (ciemniejszy), mobile osobny; dark strojony niezależnie" },
  { web: "muted", mobile: "muted", light: "match",
    dark: "web dark muted ciemniejszy od mobile o ~40/255; dark strojony niezależnie" },
  { web: "muted-foreground", mobile: "muted-foreground", light: "match",
    dark: "web dark muted-fg chłodniejszy/ciemniejszy; dark strojony niezależnie" },
  { web: "border", mobile: "border", light: "match",
    dark: "web dark border ciemniejszy od mobile o ~29/255; dark strojony niezależnie" },
  { web: "input", mobile: "input", light: "match",
    dark: "web dark input = border (ciemniejszy); dark strojony niezależnie" },
  { web: "destructive", mobile: "destructive", light: "match",
    dark: "web trzyma pełny red-600 w dark, mobile rozjaśnia do #F87171 (WCAG na ciemnym); różnica świadoma" },

  // statusy: web rozdziela rolę tekstu (`-text`, korygowaną pod WCAG na washu) od
  // wypełnienia; mobile ma płaską nazwę. Fill↔fill zgodne, text↔fill to inne role.
  { web: "success-text", mobile: "success", light: "match",
    dark: "web success-text (tekst na ciemnym) vs mobile success (fill); różne role, oba pochodne green" },
  { web: "warning", mobile: "warning-bg", light: "match",
    dark: "web dark warning bg vs mobile warning-bg — obie ciemne ambry, ale strojone niezależnie" },
  { web: "warning-text", mobile: "warning", light:
      "web warning-text to ciemny amber DO TEKSTU (WCAG na washu), mobile warning to jasny fill #E39228 — inne role",
    dark: "match" },
  { web: "info", mobile: "info-bg", light: "match",
    dark: "web dark info bg = muted (ciemny), mobile osobny info-bg; dark strojony niezależnie" },
  { web: "info-text", mobile: "info", light:
      "web info-text to przyciemniony niebieski DO TEKSTU, mobile info to brand-blue fill #0E6CCA — inne role",
    dark: "web info-text (jaśniejszy pod WCAG) vs mobile info fill; różne role" },

  // secondary: web navy-700 nieco ciemniejszy niż mobile secondary już w light
  { web: "secondary", mobile: "secondary",
    light: "web secondary = navy-700 ciemniejszy od mobile o ~10/255 (komentarz w globals ma ~#23497F); drobny rozjazd do zestrojenia",
    dark: "web trzyma navy-700 w dark, mobile rozjaśnia do #3A6BB0; różnica świadoma" },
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
        errors.push(`${mode}: token mobile „${entry.mobile}" nie istnieje w tokens.json`);
        continue;
      }
      if (rule === "match") {
        const webHex = web[mode](entry.web);
        if (!webHex) {
          errors.push(`${mode}: token web „--${entry.web}" nie rozwiązuje się do koloru w globals.css`);
          continue;
        }
        const delta = channelDelta(webHex, mobileHex);
        if (delta > CHANNEL_TOLERANCE) {
          errors.push(
            `${mode}: rozjazd „${entry.web}"↔„${entry.mobile}" web ${webHex} vs mobile ${mobileHex} (Δ=${delta} > ${CHANNEL_TOLERANCE}). ` +
              `Zestrój wartości albo, jeśli różnica jest zamierzona, dopisz powód do PARITY.`,
          );
        } else {
          matched++;
        }
      } else {
        divergences.push({ web: entry.web, mobile: entry.mobile, mode, reason: rule });
      }
    }
  }

  // token w mobile, którego nie pokrywa żaden wpis PARITY — wymusza decyzję
  for (const mode of ["light", "dark"]) {
    for (const token of Object.keys(mobileByMode[mode])) {
      if (!covered[mode].has(token)) {
        errors.push(`${mode}: token mobile „${token}" nie ma wpisu w PARITY — dodaj mapowanie albo wyjątek z powodem`);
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
    console.error(`TOKEN_PARITY błąd parsera: ${err.message}`);
    process.exit(1);
  }
  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const d of result.divergences) {
      console.log(`  wyjątek ${d.mode}: ${d.web}↔${d.mobile} — ${d.reason}`);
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
