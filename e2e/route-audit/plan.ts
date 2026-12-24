import { readdirSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Every address the app can render, and who is supposed to be able to open it.
 *
 * Built from the `app/` directory rather than from a hand list, so a route
 * added without a thought about roles fails this audit instead of shipping
 * unvisited. Rules and overrides carry the thinking; the scan carries the
 * truth about what exists.
 */

const APP_DIR = path.join("apps", "web", "src", "app");

export type Visitor =
  | "anonymous"
  | "owner"
  | "office"
  | "instructor"
  | "student";

/** What the audit expects the address to answer. */
export type RouteExpectation = "ok" | "disabled";

export type PlannedRoute = {
  pattern: string;
  path: string;
  as: Visitor;
  expect: RouteExpectation;
};

/** Who walks a route, and why more than one for the school panel.
 *
 * The panel is where a permission mistake hides: the owner sees everything, so
 * a page that crashes for the office or for the instructor looks healthy when
 * only the owner opens it. Those three therefore walk it together, and a role
 * that may not enter is expected to be told so on a rendered page rather than
 * to fall over.
 */
const PANEL_VISITORS: Visitor[] = ["owner", "office", "instructor"];

export type SeedIds = Record<string, string>;

/** Route groups are a folder convention, not part of the address. */
const isRouteGroup = (segment: string) =>
  segment.startsWith("(") && segment.endsWith(")");

export function scanAppRoutes(appDir: string = APP_DIR): string[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry === "page.tsx") files.push(full);
    }
  };
  walk(appDir);

  const patterns = files.map((file) => {
    const segments = file
      .split(path.sep)
      .join("/")
      .slice(appDir.split(path.sep).join("/").length)
      .split("/")
      .filter(Boolean)
      .filter((segment) => segment !== "page.tsx")
      .filter((segment) => !isRouteGroup(segment));
    return `/${segments.join("/")}`;
  });

  return [...new Set(patterns)].sort();
}

// Switched off by the pilot (SCOPE-01 to SCOPE-04). The proxy rewrites them to
// the not-found page, so 404 is the passing answer, not a failure.
const DISABLED_PREFIXES = [
  "/szkoly-jazdy",
  "/wyszukiwarka",
  "/strefa-kierowcy",
  "/redakcja",
  "/platnosci/cennik",
  // Payouts from the platform to the school, off with the marketplace module.
  "/szkoly/[slug]/finanse/rozliczenia",
  // Leads from the public search, off with the marketplace module too.
  "/szkoly/[slug]/operacje/zapytania",
];

// The checkout result sits on a dynamic segment no prefix can name.
const isDisabledCheckoutResult = (pattern: string) =>
  pattern === "/platnosci/[sessionUuid]";

// First match wins, so the longer prefix goes above the shorter one.
const VISITOR_RULES: ReadonlyArray<readonly [string, Visitor[]]> = [
  ["/szkoly/[slug]", PANEL_VISITORS],
  ["/szkoly", PANEL_VISITORS],
  ["/moje-kursy", ["student"]],
  ["/teoria", ["student"]],
  ["/kalendarz", ["student"]],
  ["/powiadomienia", ["student"]],
  ["/profil", ["student"]],
  ["/strona-glowna", ["student"]],
  ["/zgody", ["student"]],
  ["/platnosci", ["student"]],
];

/**
 * Addresses the audit cannot simply open, each with the reason.
 *
 * A skip is a decision, not an omission: it is listed here so the coverage
 * guard still counts the route as known.
 */
export const SKIPPED_ROUTES: Record<string, string> = {
  "/wyloguj":
    "signs the session out, which would break every later route in the run",
  "/rejestracja/social/uzupelnij":
    "reachable only mid-flow from an identity provider, and there is no provider in a local run",
};

/**
 * A second pair of eyes on addresses the prefix rules would place wrongly.
 * Anything not named here follows the rules above.
 */
const OVERRIDES: Record<
  string,
  { visitors?: Visitor[]; expect?: RouteExpectation }
> = {};

/** Dynamic segments and the seed identifier that fills each. */
const PARAM_IDS: Record<string, string> = {
  "[slug]": "schoolSlug",
  "[courseuuid]": "schoolCourseUuid",
  "[tab]": "studentTab",
  "[examuuid]": "schoolExamUuid",
  "[staffuuid]": "staffUuid",
  "[instructoruuid]": "instructorUuid",
  "[sessionuuid]": "theorySessionUuid",
  "[lessonUuid]": "lessonUuid",
  "[branchUuid]": "branchUuid",
  "[offerUuid]": "courseOfferUuid",
  "[enrollmentUuid]": "schoolCourseUuid",
  "[uuid]": "learnerCourseUuid",
  "[categoryId]": "theoryCategoryId",
  "[sessionUuid]": "anyUuid",
  "[postUuid]": "anyUuid",
  "[stepSlug]": "anyStepSlug",
  "[citySlug]": "anyCitySlug",
  "[uid]": "anyUid",
  "[token]": "anyToken",
};

/** Where one pattern needs a different record than the segment name implies. */
const PARAM_IDS_BY_PATTERN: Record<string, Record<string, string>> = {
  "/szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]": {
    "[courseuuid]": "examCourseUuid",
  },
};

/**
 * Where a role reaches a narrower set of records than the one the ids came from.
 *
 * An instructor sees their own learners and nobody else's, so a card resolved
 * from the owner's list answers "nie znaleziono" and the audit measures the
 * error page. A pattern override still wins, because it exists to keep a pair
 * of ids pointing at the same record.
 */
const PARAM_IDS_BY_VISITOR: Record<string, Record<string, string>> = {
  instructor: {
    "[courseuuid]": "instructorCourseUuid",
    "[enrollmentUuid]": "instructorCourseUuid",
  },
};

/**
 * Where a role needs a different record for one pattern, not for a segment.
 *
 * The exam sheet is both cases at once: two ids that have to name one record,
 * and a scope narrower than the one the owner's ids came from. A segment rule
 * cannot say that, because `[courseuuid]` appears on a dozen other patterns
 * where the instructor's own first course is the right answer. So this map
 * wins over both of the ones above.
 */
const PARAM_IDS_BY_VISITOR_AND_PATTERN: Record<
  string,
  Record<string, Record<string, string>>
> = {
  instructor: {
    "/szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]": {
      "[courseuuid]": "instructorExamCourseUuid",
      "[examuuid]": "instructorExamUuid",
    },
  },
};

/** Every identifier the patterns can ask for, so a test can stub them all. */
export const PARAM_ID_KEYS: string[] = [
  ...new Set([
    ...Object.values(PARAM_IDS),
    ...Object.values(PARAM_IDS_BY_PATTERN).flatMap((bySegment) =>
      Object.values(bySegment),
    ),
    ...Object.values(PARAM_IDS_BY_VISITOR).flatMap((bySegment) =>
      Object.values(bySegment),
    ),
    ...Object.values(PARAM_IDS_BY_VISITOR_AND_PATTERN).flatMap((byPattern) =>
      Object.values(byPattern).flatMap((bySegment) => Object.values(bySegment)),
    ),
  ]),
];

const visitorsFor = (pattern: string): Visitor[] => {
  const rule = VISITOR_RULES.find(
    ([prefix]) => pattern === prefix || pattern.startsWith(`${prefix}/`),
  );
  // Everything the rules do not claim is a public or an auth page, and those
  // are exactly the ones a stranger has to be able to open.
  return rule ? rule[1] : ["anonymous"];
};

const isDisabled = (pattern: string) =>
  isDisabledCheckoutResult(pattern) ||
  DISABLED_PREFIXES.some(
    (prefix) => pattern === prefix || pattern.startsWith(`${prefix}/`),
  );

/**
 * Turns the scanned patterns into addresses to open.
 *
 * Throws naming the route when a pattern has a segment no identifier fills:
 * that is the guard the audit exists for, and a thrown error inside a test is
 * a failing test.
 */
export function buildPlan(patterns: string[], ids: SeedIds): PlannedRoute[] {
  const planned: PlannedRoute[] = [];

  for (const pattern of patterns) {
    if (pattern in SKIPPED_ROUTES) continue;

    const override = OVERRIDES[pattern] ?? {};
    const expect: RouteExpectation =
      override.expect ?? (isDisabled(pattern) ? "disabled" : "ok");
    const visitors = override.visitors ?? visitorsFor(pattern);

    const fill = (as: Visitor) =>
      pattern
        .split("/")
        .map((segment) => {
          if (!segment.startsWith("[")) return segment;
          const key =
            PARAM_IDS_BY_VISITOR_AND_PATTERN[as]?.[pattern]?.[segment] ??
            PARAM_IDS_BY_PATTERN[pattern]?.[segment] ??
            PARAM_IDS_BY_VISITOR[as]?.[segment] ??
            PARAM_IDS[segment];
          if (!key) {
            throw new Error(
              `Route ${pattern} has the dynamic segment ${segment}, which no seed identifier fills. ` +
                "Add it to PARAM_IDS in e2e/route-audit/plan.ts and resolve it in seed-ids.ts.",
            );
          }
          const value = ids[key];
          if (!value) {
            throw new Error(
              `Route ${pattern} needs the seed identifier ${key}, which resolveSeedIds did not find.`,
            );
          }
          return value;
        })
        .join("/");

    for (const as of visitors)
      planned.push({ pattern, path: fill(as), as, expect });
  }

  return planned;
}
