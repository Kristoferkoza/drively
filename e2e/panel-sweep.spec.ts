import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { signInAs, type DemoRole } from "./auth-state";
import { KNOWN_PANEL_FINDINGS, findingKey } from "./panel-sweep/baseline";
import { buildPlan, scanAppRoutes, type PlannedRoute } from "./route-audit/plan";
import { PLACEHOLDER_UUID, resolveSeedIds } from "./route-audit/seed-ids";
import { PHONE, undersizedTargets } from "./touch-targets";

/*
 * Every panel address the owner and the office can open, measured on a phone
 * and on a desktop, in both themes.
 *
 * The route audit asks whether an address answers at all. This asks whether the
 * answer is usable: a control a thumb can hit, a layout that does not slide
 * sideways, and text that can be read on the surface it sits on.
 *
 * The addresses come from the same generated plan, so a panel screen added
 * without a thought about phones is swept here rather than shipping unmeasured.
 *
 * Eight minutes of navigation keep it out of the default suite, see the
 * `grepInvert` note in `playwright.config.ts`. Run it with:
 *   DRIVELY_E2E_SWEEP=1 node scripts/claude/web-e2e.mjs e2e/panel-sweep.spec.ts
 *
 * A defect this finds is a queue row and an entry in `panel-sweep/baseline.ts`,
 * not a fix smuggled into the change that found it.
 */

const DESKTOP = { width: 1280, height: 900 };
const PANEL_ROLES = ["owner", "office"] as const;

type Finding = { route: string; problems: string[] };

/**
 * The panel addresses of one role, in the order the plan produced them.
 *
 * An address the seed could not fill keeps `PLACEHOLDER_UUID` and answers "nie
 * znaleziono". The route audit wants exactly that answer; this sweep would be
 * measuring the not-found page and filing its controls against a panel screen
 * nobody opened, so those addresses are named and left out rather than counted
 * as swept.
 */
function panelRoutes(ids: Record<string, string>): PlannedRoute[] {
  return buildPlan(scanAppRoutes(), ids).filter(
    (route) =>
      (PANEL_ROLES as readonly string[]).includes(route.as) &&
      route.expect === "ok" &&
      !route.path.includes(PLACEHOLDER_UUID),
  );
}

/** How far the page can be scrolled sideways, which on a phone should be none. */
async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() =>
    Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth),
  );
}

async function colourContrastViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  return results.violations.flatMap((violation) =>
    violation.nodes.slice(0, 3).map((node) => node.html.slice(0, 120)),
  );
}

/**
 * Opens an address and waits for the panel to settle.
 *
 * The controls this measures are drawn after hydration, and a panel screen
 * fetches its own data, so a measurement taken at load counts a skeleton.
 */
async function openSettled(page: Page, path: string): Promise<string | null> {
  try {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => {});
    return null;
  } catch (error) {
    return error instanceof Error ? error.message.split(String.fromCharCode(10))[0] : String(error);
  }
}

// The sweep keeps a trace of a few hundred navigations otherwise, which
// outgrows the machine before it can report anything.
test.use({ trace: "off" });

test.describe("przemiatanie panelu @sweep", () => {
  test.setTimeout(20 * 60 * 1000);

  test("każdy ekran panelu mieści się w telefonie", async ({ context }) => {
    let page = await context.newPage();
    await page.setViewportSize(PHONE);
    const { ids } = await resolveSeedIds(page);
    const routes = panelRoutes(ids);

    const findings: Finding[] = [];
    let visitor: string | null = null;
    let sinceNewPage = 0;

    for (const route of routes) {
      if (sinceNewPage >= 25) {
        const stale = page;
        page = await context.newPage();
        await page.setViewportSize(PHONE);
        await stale.close();
        sinceNewPage = 0;
        visitor = null;
      }
      sinceNewPage += 1;

      if (route.as !== visitor) {
        await signInAs(page, route.as as DemoRole);
        visitor = route.as;
      }

      const key = findingKey(route.as, route.pattern);
      if (KNOWN_PANEL_FINDINGS[key]) continue;

      const problems: string[] = [];
      const navigationError = await openSettled(page, route.path);
      // Measuring after a failed navigation measures whatever the previous
      // address left on screen, and reports its controls against this one.
      if (navigationError) {
        findings.push({ route: key, problems: [`nawigacja: ${navigationError}`] });
        continue;
      }

      const overflow = await horizontalOverflow(page);
      if (overflow > 0) problems.push(`przewija się w bok o ${overflow} px`);

      const small = await undersizedTargets(page);
      if (small.length) {
        problems.push(
          `cele poniżej 44 px: ${small
            .slice(0, 5)
            .map((target) => `${target.label} ${target.width}x${target.height}`)
            .join(", ")}`,
        );
      }

      if (problems.length) findings.push({ route: key, problems });
    }

    const summary = findings
      .map((finding) => `- ${finding.route}\n    ${finding.problems.join("\n    ")}`)
      .join(String.fromCharCode(10));
    expect(findings, `${String.fromCharCode(10)}${summary}${String.fromCharCode(10)}`).toEqual([]);
  });

  test("każdy ekran panelu ma kontrast w obu motywach", async ({ context }) => {
    let page = await context.newPage();
    await page.setViewportSize(DESKTOP);
    const { ids } = await resolveSeedIds(page);
    const routes = panelRoutes(ids);

    const findings: Finding[] = [];
    let sinceNewPage = 0;

    for (const theme of ["light", "dark"] as const) {
      let visitor: string | null = null;
      await page.emulateMedia({ colorScheme: theme });

      for (const route of routes) {
        if (sinceNewPage >= 25) {
          const stale = page;
          page = await context.newPage();
          await page.setViewportSize(DESKTOP);
          await page.emulateMedia({ colorScheme: theme });
          await stale.close();
          sinceNewPage = 0;
          visitor = null;
        }
        sinceNewPage += 1;

        if (route.as !== visitor) {
          await signInAs(page, route.as as DemoRole);
          visitor = route.as;
        }

        const key = `${theme} ${findingKey(route.as, route.pattern)}`;
        if (KNOWN_PANEL_FINDINGS[key]) continue;

        const navigationError = await openSettled(page, route.path);
        if (navigationError) {
          findings.push({ route: key, problems: [`nawigacja: ${navigationError}`] });
          continue;
        }

        const violations = await colourContrastViolations(page);
        if (violations.length) findings.push({ route: key, problems: violations });
      }
    }

    const summary = findings
      .map((finding) => `- ${finding.route}\n    ${finding.problems.join("\n    ")}`)
      .join(String.fromCharCode(10));
    expect(findings, `${String.fromCharCode(10)}${summary}${String.fromCharCode(10)}`).toEqual([]);
  });
});
