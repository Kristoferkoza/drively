import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { signInAs, type DemoRole } from "./auth-state";
import { KNOWN_PANEL_FINDINGS, findingKey } from "./panel-sweep/baseline";
import {
  buildPlan,
  scanAppRoutes,
  type PlannedRoute,
} from "./route-audit/plan";
import { PLACEHOLDER_UUID, resolveSeedIds } from "./route-audit/seed-ids";
import { PHONE, undersizedTargets } from "./touch-targets";

/*
 * Every address a signed-in role can open, measured on a phone and on a
 * desktop, in both themes.
 *
 * The route audit asks whether an address answers at all. This asks whether the
 * answer is usable: a control a thumb can hit, a layout that does not slide
 * sideways, and text that can be read on the surface it sits on.
 *
 * The addresses come from the same generated plan, so a screen added without a
 * thought about phones is swept here rather than shipping unmeasured.
 *
 * A quarter of an hour of navigation keeps it out of the default suite, see the
 * `grepInvert` note in `playwright.config.ts`. Run it with:
 *   DRIVELY_E2E_SWEEP=1 node scripts/claude/web-e2e.mjs e2e/panel-sweep.spec.ts
 *
 * A defect this finds is a queue row and an entry in `panel-sweep/baseline.ts`,
 * not a fix smuggled into the change that found it.
 */

const DESKTOP = { width: 1280, height: 900 };
// A stranger walks the public part and the auth pages, which no signed-in role
// reaches: signing in is exactly what those addresses are for.
const SWEPT_ROLES = [
  "owner",
  "office",
  "instructor",
  "student",
  "anonymous",
] as const;
const THEMES = ["light", "dark"] as const;

// A panel screen can take half a minute when three workers share one local
// backend, and Playwright's own 30 s would file that as a broken address.
const NAVIGATION_TIMEOUT = 60_000;

// Chromium holds the detached document of every navigation, and one page
// walking sixty addresses outgrows the machine before the sweep can report.
const NAVIGATIONS_PER_PAGE = 25;

type Finding = { route: string; problems: string[] };
type Viewport = { width: number; height: number };

/**
 * One role's addresses, in the order the plan produced them.
 *
 * An address the seed could not fill keeps `PLACEHOLDER_UUID` and answers "nie
 * znaleziono". The route audit wants exactly that answer; this sweep would be
 * measuring the not-found page and filing its controls against a screen nobody
 * opened, so those addresses are left out rather than counted as swept.
 *
 * One of them will not be filled by seeding more rows. The lesson documentation
 * print view is linked from inside the export panel and from nowhere else, so
 * no list page carries its address and the resolver, which reads addresses off
 * links, has nothing to read. Measuring it needs either a link to it on the
 * documentation card, the way the learner's print view has one, or a resolver
 * that clicks through a dialog.
 */
function routesFor(role: string, ids: Record<string, string>): PlannedRoute[] {
  return buildPlan(scanAppRoutes(), ids).filter(
    (route) =>
      route.as === role &&
      route.expect === "ok" &&
      !route.path.includes(PLACEHOLDER_UUID),
  );
}

/** How far the page can be scrolled sideways, which on a phone should be none. */
async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() =>
    Math.round(
      document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  );
}

async function colourContrastViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withRules(["color-contrast"])
    .analyze();
  return results.violations.flatMap((violation) =>
    violation.nodes.slice(0, 3).map((node) => node.html.slice(0, 120)),
  );
}

/** What a thumb cannot reach on this screen, named with its measurements. */
async function thumbProblems(page: Page): Promise<string[]> {
  const problems: string[] = [];

  const overflow = await horizontalOverflow(page);
  if (overflow > 0) problems.push(`scrolls sideways by ${overflow} px`);

  const small = await undersizedTargets(page);
  if (small.length) {
    problems.push(
      `targets under 44 px: ${small
        .slice(0, 5)
        .map((target) => `${target.label} ${target.width}x${target.height}`)
        .join(", ")}`,
    );
  }

  return problems;
}

/**
 * Opens an address and waits for the screen to settle.
 *
 * The controls this measures are drawn after hydration, and a panel screen
 * fetches its own data, so a measurement taken at load counts a skeleton.
 */
async function openSettled(page: Page, path: string): Promise<string | null> {
  try {
    await page.goto(path, {
      waitUntil: "domcontentloaded",
      timeout: NAVIGATION_TIMEOUT,
    });
    await page
      .waitForLoadState("networkidle", { timeout: 3000 })
      .catch(() => {});
    return null;
  } catch (error) {
    return error instanceof Error
      ? error.message.split(String.fromCharCode(10))[0]
      : String(error);
  }
}

/** Walks one role's addresses and hands each settled screen to `measure`. */
async function walk(
  context: BrowserContext,
  role: (typeof SWEPT_ROLES)[number],
  viewport: Viewport,
  theme: (typeof THEMES)[number] | null,
  keyOf: (pattern: string) => string,
  measure: (page: Page) => Promise<string[]>,
): Promise<Finding[]> {
  const open = async () => {
    const fresh = await context.newPage();
    await fresh.setViewportSize(viewport);
    if (theme) await fresh.emulateMedia({ colorScheme: theme });
    return fresh;
  };

  let page = await open();
  // Resolving the ids signs in as the owner and then as a learner, so the role
  // this walk is about has to be entered afterwards, not before. For a stranger
  // that means dropping those sessions, or the auth pages redirect away.
  const { ids } = await resolveSeedIds(page);
  const routes = routesFor(role, ids);
  if (role === "anonymous") await context.clearCookies();
  else await signInAs(page, role as DemoRole);

  const findings: Finding[] = [];
  let sinceNewPage = 0;

  for (const route of routes) {
    if (sinceNewPage >= NAVIGATIONS_PER_PAGE) {
      const stale = page;
      page = await open();
      await stale.close();
      sinceNewPage = 0;
    }
    sinceNewPage += 1;

    const key = keyOf(route.pattern);
    if (KNOWN_PANEL_FINDINGS[key]) continue;

    const navigationError = await openSettled(page, route.path);
    // Measuring after a failed navigation measures whatever the previous
    // address left on screen, and reports its controls against this one.
    if (navigationError) {
      findings.push({
        route: key,
        problems: [`navigation: ${navigationError}`],
      });
      continue;
    }

    const problems = await measure(page);
    if (problems.length) findings.push({ route: key, problems });
  }

  return findings;
}

/** Fails with the findings laid out one address per line, not as a diff. */
function report(findings: Finding[]): void {
  const newline = String.fromCharCode(10);
  const summary = findings
    .map(
      (finding) =>
        `- ${finding.route}${newline}    ${finding.problems.join(`${newline}    `)}`,
    )
    .join(newline);
  expect(findings, `${newline}${summary}${newline}`).toEqual([]);
}

// The sweep keeps a trace of a few hundred navigations otherwise, which
// outgrows the machine before it can report anything.
test.use({ trace: "off" });

test.describe("application sweep @sweep", () => {
  test.setTimeout(20 * 60 * 1000);

  for (const role of SWEPT_ROLES) {
    test(`${role}: every screen fits a phone`, async ({ context }) => {
      report(
        await walk(
          context,
          role,
          PHONE,
          null,
          (pattern) => findingKey(role, pattern),
          thumbProblems,
        ),
      );
    });

    for (const theme of THEMES) {
      test(`${role}: contrast holds in the ${theme} theme`, async ({
        context,
      }) => {
        report(
          await walk(
            context,
            role,
            DESKTOP,
            theme,
            (pattern) => `${theme} ${findingKey(role, pattern)}`,
            colourContrastViolations,
          ),
        );
      });
    }
  }
});
