#!/usr/bin/env node
// Plans a run of the drively-ux-audit skill: every live page and every overlay
// (dialog, alert dialog, sheet, popover) of apps/web, placed in an area, given the
// personas that walk it, and cut into chunks one auditor dispatch can finish.
//
// Routes come from e2e/route-audit/plan.ts, the scan the route audit already
// trusts. Overlays are found by what a file imports and placed on the page that
// renders them by following imports upwards, because a component folder next
// to a list page is often rendered only on the detail page.
//
// Usage:
//   node scripts/claude/ux-audit-plan.mjs                 summary; exit 1 on an unplaced view
//   node scripts/claude/ux-audit-plan.mjs --json          the whole plan as JSON
//   node scripts/claude/ux-audit-plan.mjs --run <id> [--pilot] [--area a,b] [--persona p,q] [--since <sha>]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = "apps/web/src";
const CONSTANTS = "apps/backend/apps/common/demo_seed/constants.py";
const RUNTIME = ".claude/runtime/ux-audit";

export const COST = { page: 6, tabbedPage: 15, overlay: 5, mutation: 6 };
export const LIMITS = { fullUnits: 60, deltaPages: 10, sweepShots: 20 };
const VIEWPORTS = { phone: "390x844", desktop: "1440x900" };

const lane = (persona, mode, viewport, extra = {}) => ({ persona, mode, viewport, ...extra });

// Ordered by DESIGN.md §12, the order the run walks them. `=` matches one
// pattern exactly; anything else matches the pattern and everything below it,
// and the longest match wins.
export const AREAS = [
  { id: "lekcje", priority: 1, match: ["/szkoly/[slug]/lekcje", "/szkoly/[slug]/szkola/moj-grafik"],
    docs: ["school-lessons.md", "availability.md"],
    lanes: [lane("instructor", "full", "phone", { mutating: true }), lane("owner", "delta", "desktop"), lane("school-office", "delta", "desktop")] },
  { id: "kursant", priority: 2, match: ["/strona-glowna", "/moje-kursy", "/kalendarz"],
    docs: ["courses.md", "course-documents.md", "exams.md"],
    lanes: [lane("paperwork", "full", "phone", { mutating: true }), lane("student", "delta", "desktop")] },
  { id: "kursanci", priority: 3, match: ["/szkoly/[slug]/kursanci"],
    docs: ["school-students.md", "exams.md", "school-theory.md", "course-documents.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("instructor", "delta", "phone"), lane("school-office", "delta", "desktop")] },
  { id: "operacje", priority: 5, match: ["/szkoly/[slug]/operacje"],
    docs: ["school-operations.md", "school-leads.md", "student-leads.md", "support-reports.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("school-office", "delta", "desktop"), lane("instructor", "delta", "phone")] },
  { id: "kalendarz-szkoly", priority: 6, match: ["/szkoly/[slug]/szkola/kalendarz"],
    docs: ["availability.md", "school-lessons.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("instructor", "delta", "phone")] },
  { id: "pulpit", priority: 7, match: ["=/szkoly", "=/szkoly/[slug]", "/szkoly/[slug]/analityka", "/szkoly/[slug]/opinie"],
    docs: ["reviews.md", "school-operations.md"],
    lanes: [lane("owner", "full", "desktop"), lane("instructor-two-schools", "delta", "phone"), lane("school-office", "delta", "desktop")] },
  { id: "wiadomosci", priority: 8, match: ["/szkoly/[slug]/wiadomosci"],
    docs: ["school-students.md", "courses.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("instructor", "delta", "phone")] },
  { id: "finanse", priority: 8, match: ["/szkoly/[slug]/finanse"],
    docs: ["finances.md", "school-services.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("school-office", "delta", "desktop")] },
  { id: "kadra", priority: 8, match: ["/szkoly/[slug]/pracownicy"],
    docs: ["school-staff.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("school-office", "delta", "desktop")] },
  { id: "pojazdy", priority: 8, match: ["/szkoly/[slug]/pojazdy"],
    docs: ["vehicles.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("instructor", "delta", "phone")] },
  { id: "ustawienia-szkoly", priority: 8, match: ["/szkoly/[slug]/szkola"],
    docs: ["school-settings.md", "availability.md"],
    lanes: [lane("owner", "full", "desktop", { mutating: true }), lane("instructor", "delta", "phone")] },
  { id: "teoria", priority: 8, match: ["/teoria"],
    docs: ["theory.md"],
    lanes: [lane("theory-heavy", "full", "phone"), lane("enrolled", "delta", "phone")] },
  { id: "konto", priority: 8, match: ["/profil", "/powiadomienia", "/zgody", "/usuniecie-konta"],
    docs: ["profile.md", "profile-preferences.md", "notifications.md", "auth.md"],
    lanes: [lane("paperwork", "full", "phone"), lane("owner", "delta", "desktop")] },
  { id: "platnosci-operacje", priority: 8, match: ["/platnosci/operacje", "/platnosci/reklamacje"],
    docs: ["payments.md"],
    lanes: [lane("payments-staff", "full", "desktop", { mutating: true })] },
  { id: "logowanie", priority: 8,
    match: ["/logowanie", "/rejestracja", "/zapomnialem-hasla", "/sprawdz-email", "/potwierdz-email", "/reset-hasla", "/zaproszenie"],
    docs: ["auth.md"],
    lanes: [lane("anonymous", "full", "phone", { mutating: true })] },
  { id: "publiczne", priority: 8,
    match: ["=/", "/dla-szkol-jazdy", "/egzamin-teoretyczny", "/licencje", "/polityka-prywatnosci", "/polityka-zwrotow", "/regulamin", "/warunki-kursu", "/limit-zapytan"],
    docs: [],
    lanes: [lane("anonymous", "full", "phone"), lane("anonymous", "delta", "desktop", { aspects: ["precision", "flow"] })] },
  // Overlays mounted by a root layout: the bottom-nav sheet, the support report.
  { id: "powloka", priority: 8, match: [], docs: ["mobile-navigation.md", "support-reports.md"],
    lanes: [lane("paperwork", "full", "phone"), lane("owner", "full", "desktop")] },
];

// Hub pages seen by one persona per stage: a screenshot and the stage aspects,
// not a second full audit of pages the area already walks.
export const SWEEPS = [
  { id: "etapy-kursanta", after: "kursant", viewport: "phone",
    personas: ["new", "enrolled", "exam-ready", "failed-exam", "passed", "candidate", "reconsent"],
    pages: ["/strona-glowna", "/moje-kursy", "/moje-kursy/[uuid]"] },
  { id: "pusta-szkola", after: "pulpit", viewport: "desktop", personas: ["owner-new"],
    pages: ["/szkoly/[slug]", "/szkoly/[slug]/kursanci", "/szkoly/[slug]/lekcje/nadchodzace", "/szkoly/[slug]/operacje/skrzynka",
      "/szkoly/[slug]/finanse/platnosci", "/szkoly/[slug]/pracownicy", "/szkoly/[slug]/pojazdy", "/szkoly/[slug]/wiadomosci", "/szkoly/[slug]/szkola/oddzialy"] },
  { id: "pusty-instruktor", after: "lekcje", viewport: "phone", personas: ["instructor-new"],
    pages: ["/strona-glowna", "/szkoly/[slug]", "/szkoly/[slug]/lekcje/nadchodzace", "/szkoly/[slug]/szkola/moj-grafik", "/szkoly/[slug]/kursanci"] },
  { id: "waskie-uprawnienia", after: "pulpit", viewport: "desktop", personas: ["office-docs", "office-pricing"],
    pages: ["/szkoly/[slug]", "/szkoly/[slug]/kursanci", "/szkoly/[slug]/kursanci/dokumenty", "/szkoly/[slug]/finanse/cennik",
      "/szkoly/[slug]/operacje/skrzynka", "/szkoly/[slug]/pracownicy"] },
];
export const SWEEP_ASPECTS = ["stage-fit", "role-fit", "states", "understandability"];
export const DELTA_ASPECTS = ["role-fit", "stage-fit", "states", "understandability"];

// One action by one role, read by another. Run last: each one mutates.
export const HANDOFFS = [
  { id: "propozycja-instruktora", personas: ["owner", "paperwork"], steps: [
    "owner: open the card of the learner signed in as paperwork and read the pending instructor proposal",
    "paperwork: answer the proposal on /moje-kursy/[uuid]",
    "owner: reopen the card and /szkoly/[slug]/operacje/propozycje; is the answer visible and understandable" ] },
  { id: "dokumentacja-jazdy", personas: ["instructor", "enrolled", "paperwork", "exam-ready", "failed-exam"], steps: [
    "instructor: on /szkoly/[slug]/lekcje/do-uzupelnienia pick a lesson whose learner is one of the listed personas; if none, report the handoff unreachable with seed data",
    "instructor: document the lesson",
    "that learner: find the lesson and its documentation on /moje-kursy/[uuid]/jazdy" ] },
  { id: "wynik-egzaminu", personas: ["owner", "exam-ready"], steps: [
    "owner: record an exam result for the learner signed in as exam-ready on /szkoly/[slug]/kursanci/egzaminy",
    "exam-ready: find the result on /moje-kursy/[uuid]/egzaminy and the home page" ] },
];

// The walk the skill's `pilot` scope takes: the highest-priority surfaces, the
// view that confused the owner, and every learner stage on its hub pages.
export const PILOT = [
  { area: "lekcje", persona: "instructor", mode: "full", pages: ["/szkoly/[slug]/lekcje/nadchodzace", "/szkoly/[slug]/lekcje/do-uzupelnienia"] },
  { area: "kursanci", persona: "owner", mode: "full", pages: ["/szkoly/[slug]/kursanci/[courseuuid]/[tab]"] },
  { sweep: "etapy-kursanta", personas: ["new", "enrolled", "exam-ready", "passed"], pages: ["/strona-glowna", "/moje-kursy/[uuid]"] },
];

// Form controls built on a popover or dialog primitive. They are part of the
// form they sit in, not a view of their own.
const CONTROLS = [/^components\/date-picker\//, /^components\/select\//, /^components\/inputs\/TimeInput\.tsx$/,
  /^components\/form-fields\/CountryDialSelect\.tsx$/, /^components\/school-search\/location\/LocationPicker\.tsx$/,
  /^components\/image-upload\/ImageUploadControl\.tsx$/, /^components\/schedule-calendar\/components\/ScheduleCalendarNavigation\.tsx$/];
const PRIMITIVE_IMPORT = /from\s+['"]@\/components\/ui\/(dialog|alert-dialog|sheet|popover)['"]/g;
// A dialog shell other dialogs are built on: its users are the dialogs.
const BLOCK_IMPORT = /import\s*(?:type\s*)?\{[^}]*\bEntityFormDialog\b[^}]*\}\s*from/;
const BLOCK_FILE = "components/entity/EntityFormDialog.tsx";
const IMPORT_SPEC = /(?:from\s+|import\s*\(\s*)['"]((?:\.{1,2}\/|@\/)[^'"]+)['"]/g;

const isRouteGroup = (segment) => segment.startsWith("(") && segment.endsWith(")");

/** `app/(dashboard)/szkoly/[slug]/page.tsx` -> `/szkoly/[slug]`. */
export function patternOf(appFile) {
  const segments = appFile.split("/").slice(1, -1).filter((segment) => !isRouteGroup(segment));
  return `/${segments.join("/")}`;
}

export function areaOf(pattern) {
  let best = null;
  for (const area of AREAS)
    for (const rule of area.match) {
      const exact = rule.startsWith("=");
      const prefix = exact ? rule.slice(1) : rule;
      const hit = exact ? pattern === prefix : pattern === prefix || pattern.startsWith(`${prefix}/`);
      if (hit && (!best || prefix.length > best.length)) best = { area: area.id, length: prefix.length };
    }
  return best?.area ?? null;
}

/**
 * Overlays and where they render. `files` maps paths relative to apps/web/src
 * to their source; `isLive` says whether a route pattern is served.
 */
export function inventoryOverlays(files, isLive = () => true) {
  const resolve = (from, spec) => {
    const base = spec.startsWith("@/") ? spec.slice(2) : path.posix.join(path.posix.dirname(from), spec);
    return [base, `${base}.tsx`, `${base}.ts`, `${base}/index.tsx`, `${base}/index.ts`].find((c) => files.has(c)) ?? null;
  };
  const importedBy = new Map();
  for (const [file, source] of files)
    for (const match of source.matchAll(IMPORT_SPEC)) {
      const target = resolve(file, match[1]);
      if (!target) continue;
      if (!importedBy.has(target)) importedBy.set(target, new Set());
      importedBy.get(target).add(file);
    }

  const candidates = [...files.keys()].filter((file) => {
    if (file.startsWith("components/ui/") || file === BLOCK_FILE || CONTROLS.some((c) => c.test(file))) return false;
    const source = files.get(file);
    return source.match(PRIMITIVE_IMPORT) !== null || BLOCK_IMPORT.test(source);
  });
  const candidateSet = new Set(candidates);

  // The nearest live pages only: a shared barrel can put a calendar popover on
  // seventy pages at depth six, and the one that shows it is at depth two. A
  // switched-off page does not stop the search, it only gets remembered.
  const hosts = (start) => {
    const seen = new Set([start]);
    const disabledPages = new Set();
    let frontier = [start];
    while (frontier.length) {
      const pages = [], layouts = [], next = [];
      for (const file of frontier)
        for (const importer of importedBy.get(file) ?? []) {
          if (seen.has(importer)) continue;
          seen.add(importer);
          if (importer.endsWith("/page.tsx")) {
            const pattern = patternOf(importer);
            if (isLive(pattern)) pages.push(pattern);
            else disabledPages.add(pattern);
          } else if (importer.endsWith("/layout.tsx")) layouts.push(patternOf(importer));
          else next.push(importer);
        }
      if (pages.length || layouts.length)
        return { pages: [...new Set(pages)].sort(), layouts: [...new Set(layouts)].sort(), disabledPages: [...disabledPages].sort() };
      frontier = next;
    }
    return { pages: [], layouts: [], disabledPages: [...disabledPages].sort() };
  };

  const texts = (source, pattern) =>
    [...new Set([...source.matchAll(pattern)].map((m) => m[1].trim()).filter((t) => t.length > 1))].slice(0, 3);
  const TITLE = /<(?:AlertDialog|Dialog|Sheet)Title[^>]*>\s*([^<{}]+?)\s*</g;
  const TITLE_PROP = /\btitle=["']([^"']+)["']/g;
  const TRIGGER = /<(?:AlertDialog|Dialog|Sheet|Popover)Trigger[\s\S]{0,300}?>\s*([^<>{}\n]{2,60}?)\s*</g;

  const overlays = [];
  const parts = new Map();
  for (const file of candidates) {
    const importers = [...(importedBy.get(file) ?? [])];
    // A file only other overlays import is a piece of them, not a view.
    if (importers.length && importers.every((i) => candidateSet.has(i))) {
      for (const owner of importers) parts.set(owner, [...(parts.get(owner) ?? []), file]);
      continue;
    }
    const source = files.get(file);
    const kinds = [...new Set([...source.matchAll(PRIMITIVE_IMPORT)].map((m) => m[1]))];
    overlays.push({
      file,
      kinds: kinds.length ? kinds : ["dialog"],
      // `title=` is the dialog's title only on the shell; elsewhere it names a card.
      titles: [...texts(source, TITLE), ...(BLOCK_IMPORT.test(source) ? texts(source, TITLE_PROP) : [])].slice(0, 3),
      triggers: texts(source, TRIGGER),
      ...hosts(file),
    });
  }
  for (const overlay of overlays) {
    overlay.parts = (parts.get(overlay.file) ?? []).sort();
    for (const part of overlay.parts) {
      const source = files.get(part);
      overlay.titles.push(...texts(source, TITLE), ...(BLOCK_IMPORT.test(source) ? texts(source, TITLE_PROP) : []));
    }
    overlay.titles = [...new Set(overlay.titles)].slice(0, 4);
  }
  return overlays.sort((a, b) => a.file.localeCompare(b.file));
}

const areaOrder = (id) => AREAS.findIndex((area) => area.id === id);

/** Pins every overlay to one live page (or to the shell) and reports what fits nowhere. */
export function placeOverlays(overlays, livePatterns) {
  const live = new Set(livePatterns);
  const placed = new Map();
  const skipped = [];
  const errors = [];
  const firstLivePage = (areaId) => livePatterns.filter((p) => areaOf(p) === areaId).sort()[0];
  for (const overlay of overlays) {
    const livePages = overlay.pages.filter((p) => live.has(p));
    let home = null;
    // A root layout mounts it on every signed-in page, so it is the shell's.
    if (overlay.layouts.includes("/")) {
      home = "@powloka";
    } else if (livePages.length) {
      home = [...livePages].sort((a, b) => areaOrder(areaOf(a)) - areaOrder(areaOf(b)) || a.localeCompare(b))[0];
    } else if (overlay.layouts.length) {
      home = firstLivePage(areaOf(overlay.layouts[0]));
    } else if (overlay.disabledPages.length) {
      skipped.push({ file: overlay.file, reason: "rendered only on routes the pilot switches off" });
      continue;
    }
    if (!home) {
      errors.push(`overlay ${overlay.file} renders on no live page (pages: ${overlay.pages.join(", ") || "none"})`);
      continue;
    }
    if (!placed.has(home)) placed.set(home, []);
    placed.get(home).push(overlay);
  }
  return { placed, skipped, errors };
}

/** Cuts pages into chunks under the budget, in order, never splitting a page. */
export function pack(items, costOf, limit) {
  const chunks = [];
  let current = [], units = 0;
  for (const item of items) {
    const cost = costOf(item);
    if (current.length && units + cost > limit) {
      chunks.push(current);
      current = [];
      units = 0;
    }
    current.push(item);
    units += cost;
  }
  if (current.length) chunks.push(current);
  return chunks;
}

export function buildChunks({ livePatterns, placed, only = null }) {
  const chunks = [];
  const pageCost = (pattern, withOverlays) =>
    COST.page + (pattern.includes("[tab]") ? COST.tabbedPage : 0) +
    (withOverlays ? (placed.get(pattern)?.length ?? 0) * COST.overlay : 0);
  const selected = (spec) => !only || only.some((o) => Object.entries(o).every(([k, v]) =>
    k === "pages" || k === "personas" || spec[k] === v));
  const pagesFor = (spec, pages) => {
    const rule = only?.find((o) => Object.entries(o).every(([k, v]) => k === "pages" || k === "personas" || spec[k] === v));
    return rule?.pages ? pages.filter((p) => rule.pages.includes(p)) : pages;
  };

  const sweepChunks = (sweep) => {
    const rule = only?.find((o) => o.sweep === sweep.id);
    if (only && !rule) return [];
    const personas = rule?.personas ?? sweep.personas;
    const pages = (rule?.pages ?? sweep.pages).filter((p) => livePatterns.includes(p));
    const perChunk = Math.max(1, Math.floor(LIMITS.sweepShots / Math.max(1, pages.length)));
    return pack(personas, () => 1, perChunk).map((group, i) => ({
      id: `sweep.${sweep.id}.${i + 1}`, area: `sweep:${sweep.id}`, mode: "sweep", personas: group,
      viewport: VIEWPORTS[sweep.viewport], aspects: SWEEP_ASPECTS, mutating: false, docs: [],
      views: pages.map((pattern) => ({ pattern, overlays: [] })),
    }));
  };

  for (const area of AREAS) {
    const pages = livePatterns.filter((p) => areaOf(p) === area.id).sort();
    const shellOverlays = area.id === "powloka" ? placed.get("@powloka") ?? [] : [];
    const ordered = [...area.lanes].sort((a, b) =>
      Number(Boolean(a.mutating)) - Number(Boolean(b.mutating)) || (a.mode === "full" ? -1 : 1) - (b.mode === "full" ? -1 : 1));
    for (const laneSpec of ordered) {
      const spec = { area: area.id, persona: laneSpec.persona, mode: laneSpec.mode };
      if (!selected(spec)) continue;
      const lanePages = pagesFor(spec, pages);
      const full = laneSpec.mode === "full";
      const groups = shellOverlays.length && !lanePages.length
        ? pack(shellOverlays, () => COST.overlay, LIMITS.fullUnits).map((overlays) => ({ overlays }))
        : (full
          ? pack(lanePages, (p) => pageCost(p, true), LIMITS.fullUnits - (laneSpec.mutating ? COST.mutation : 0))
          : pack(lanePages, () => 1, LIMITS.deltaPages)).map((group) => ({ pages: group }));
      groups.forEach((group, i) => chunks.push({
        id: `${area.id}.${laneSpec.persona}.${laneSpec.mode}.${i + 1}`,
        area: area.id, priority: area.priority, mode: laneSpec.mode, personas: [laneSpec.persona],
        viewport: VIEWPORTS[laneSpec.viewport], mutating: Boolean(laneSpec.mutating) && full,
        aspects: laneSpec.aspects ?? (full ? "all" : DELTA_ASPECTS), docs: area.docs,
        views: group.overlays
          ? [{ pattern: "(any page of the signed-in area)", overlays: group.overlays }]
          : group.pages.map((pattern) => ({ pattern, overlays: full ? placed.get(pattern) ?? [] : [] })),
      }));
    }
    for (const sweep of SWEEPS.filter((s) => s.after === area.id)) chunks.push(...sweepChunks(sweep));
  }
  if (!only)
    for (const handoff of HANDOFFS)
      chunks.push({ id: `handoff.${handoff.id}`, area: "handoff", mode: "handoff", personas: handoff.personas,
        viewport: "persona default", mutating: true, aspects: ["handoff", "understandability", "states"], docs: [],
        steps: handoff.steps, views: [] });
  return chunks;
}

export function validatePlan({ livePatterns, personas, placeErrors }) {
  const errors = [...placeErrors];
  for (const pattern of livePatterns) if (!areaOf(pattern)) errors.push(`route ${pattern} belongs to no area; add it to AREAS`);
  const used = new Set([...AREAS.flatMap((a) => a.lanes.map((l) => l.persona)), ...SWEEPS.flatMap((s) => s.personas),
    ...HANDOFFS.flatMap((h) => h.personas)]);
  for (const persona of used) if (persona !== "anonymous" && !personas.has(persona))
    errors.push(`persona ${persona} is not a demo account in ${CONSTANTS}`);
  for (const sweep of SWEEPS) for (const page of sweep.pages)
    if (!livePatterns.includes(page)) errors.push(`sweep ${sweep.id} names ${page}, which is not a live route`);
  return errors;
}

/** The nearest live ancestor a dynamic page is opened from, by clicking a row. */
function reachFrom(pattern, live) {
  if (pattern === "/szkoly/[slug]") return "/szkoly (choose the school)";
  const segments = pattern.split("/");
  for (let n = segments.length - 1; n > 1; n--) {
    const candidate = segments.slice(0, n).join("/");
    if (live.has(candidate) && !/\[(?!slug\])/.test(candidate)) return candidate;
  }
  return "/strona-glowna";
}

function renderPacket(chunk, runId, index, total, live) {
  const lines = [
    `# UX audit packet ${chunk.id}`, "",
    `- Run: ${runId}, chunk ${index + 1} of ${total}`,
    `- Mode: ${chunk.mode}${chunk.mutating ? " (mutating: tier T2 allowed, report MUTATED)" : " (tiers T0 and T1 only)"}`,
    `- Personas: ${chunk.personas.map((p) => (p === "anonymous" ? "anonymous (no sign-in)" : `\`${p}\``)).join(", ")}. ` +
      `E-mail is the persona key at DEMO_EMAIL_DOMAIN (\`apps/backend/apps/common/brand.py\`), password DEMO_PASSWORD (\`${CONSTANTS}\`).`,
    `- Viewport: ${chunk.viewport}`,
    `- Aspects: ${chunk.aspects === "all" ? "all of references/aspects.md" : chunk.aspects.join(", ")}`,
    `- Feature docs: ${chunk.docs.length ? chunk.docs.map((d) => `docs/features/${d}`).join(", ") : "none"}`,
    `- Screenshots: \`ux-${runId}-${chunk.id}-<nn>.png\``, "",
  ];
  if (chunk.steps) lines.push("## Steps", "", ...chunk.steps.map((s, i) => `${i + 1}. ${s}`), "");
  if (chunk.views.length) lines.push("## Views", "");
  chunk.views.forEach((view, i) => {
    const dynamic = view.pattern.includes("[") && view.pattern !== "/szkoly/[slug]" ? ` (open from \`${reachFrom(view.pattern, live)}\`)` : "";
    lines.push(`${i + 1}. \`${view.pattern}\`${dynamic}`);
    for (const overlay of view.overlays) {
      const detail = [overlay.titles.length && `titles: ${overlay.titles.map((t) => `"${t}"`).join(", ")}`,
        overlay.triggers.length && `triggers: ${overlay.triggers.map((t) => `"${t}"`).join(", ")}`,
        overlay.parts.length && `parts: ${overlay.parts.map((p) => path.posix.basename(p)).join(", ")}`].filter(Boolean).join("; ");
      lines.push(`   - overlay (${overlay.kinds.join("/")}) \`apps/web/src/${overlay.file}\`${detail ? `: ${detail}` : ""}`);
    }
  });
  return `${lines.join("\n")}\n`;
}

function readWebSources() {
  const files = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.tsx?$/.test(entry)) files.set(path.relative(SRC, full).split(path.sep).join("/"), readFileSync(full, "utf8"));
    }
  };
  walk(SRC);
  return files;
}

async function main() {
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const list = (name) => option(name)?.split(",").map((s) => s.trim()).filter(Boolean) ?? null;

  const routes = await import("../../e2e/route-audit/plan.ts");
  const patterns = routes.scanAppRoutes();
  const stubIds = Object.fromEntries(routes.PARAM_ID_KEYS.map((key) => [key, "x"]));
  const disabled = new Set(routes.buildPlan(patterns, stubIds).filter((r) => r.expect === "disabled").map((r) => r.pattern));
  const livePatterns = patterns.filter((p) => !disabled.has(p) && !(p in routes.SKIPPED_ROUTES));
  const personas = new Set([...readFileSync(CONSTANTS, "utf8").matchAll(/f"([a-z-]+)@\{DEMO_(?:EMAIL_)?DOMAIN\}"/g)].map((m) => m[1]));

  const files = readWebSources();
  const liveSet = new Set(livePatterns);
  const overlays = inventoryOverlays(files, (pattern) => liveSet.has(pattern));
  const { placed, skipped, errors: placeErrors } = placeOverlays(overlays, livePatterns);
  const errors = validatePlan({ livePatterns, personas, placeErrors });

  let only = args.includes("--pilot") ? PILOT : null;
  let chunks = buildChunks({ livePatterns, placed, only });
  const areas = list("--area");
  const personaFilter = list("--persona");
  const since = option("--since");
  if (areas) chunks = chunks.filter((c) => areas.includes(c.area) || areas.some((a) => c.area === `sweep:${a}`));
  if (personaFilter) chunks = chunks.filter((c) => c.personas.some((p) => personaFilter.includes(p)));
  if (since) {
    const changed = execFileSync("git", ["diff", "--name-only", `${since}..HEAD`, "--", SRC], { encoding: "utf8" })
      .split("\n").filter(Boolean).map((f) => f.slice(SRC.length + 1));
    const touched = new Set();
    for (const file of changed) {
      if (file.endsWith("/page.tsx")) touched.add(patternOf(file));
      const overlay = overlays.find((o) => o.file === file || o.parts.includes(file));
      overlay?.pages.forEach((p) => touched.add(p));
    }
    const touchedAreas = new Set([...touched].map(areaOf).filter(Boolean));
    chunks = chunks.filter((c) => touchedAreas.has(c.area) || c.views.some((v) => touched.has(v.pattern)));
  }

  const plan = { generatedFrom: execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim(),
    livePages: livePatterns.length, disabledPages: disabled.size, overlays: overlays.length,
    skippedOverlays: skipped, chunks };

  if (args.includes("--json")) console.log(JSON.stringify(plan, null, 2));
  else {
    console.log(`UX_AUDIT_PLAN live=${livePatterns.length} disabled=${disabled.size} overlays=${overlays.length} ` +
      `skipped_overlays=${skipped.length} chunks=${chunks.length} errors=${errors.length}`);
    const byArea = new Map();
    for (const chunk of chunks) byArea.set(chunk.area, (byArea.get(chunk.area) ?? 0) + 1);
    for (const [area, count] of byArea) console.log(`  ${area}: ${count}`);
  }
  for (const error of errors) console.error(`ERROR: ${error}`);
  if (errors.length) process.exit(1);

  const runId = option("--run");
  if (!runId) return;
  const dir = path.join(RUNTIME, runId);
  mkdirSync(path.join(dir, "packets"), { recursive: true });
  mkdirSync(path.join(dir, "raw"), { recursive: true });
  writeFileSync(path.join(dir, "plan.json"), `${JSON.stringify(plan, null, 2)}\n`);
  const live = new Set(livePatterns);
  chunks.forEach((chunk, i) => writeFileSync(path.join(dir, "packets", `${chunk.id}.md`), renderPacket(chunk, runId, i, chunks.length, live)));
  const progress = path.join(dir, "progress.md");
  if (!existsSync(progress))
    writeFileSync(progress, [`# UX audit ${runId}`, "", `Plan from ${plan.generatedFrom}, ${chunks.length} chunks.`, "",
      ...chunks.map((c) => `- [ ] ${c.id}`), ""].join("\n"));
  console.log(`UX_AUDIT_RUN ${dir}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
