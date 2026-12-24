import { expect, test, type Page } from "@playwright/test";

import { signInAs, type DemoRole } from "./auth-state";
import { KNOWN_ROUTE_FAILURES, failureKey } from "./route-audit/baseline";
import {
  buildPlan,
  PARAM_ID_KEYS,
  scanAppRoutes,
  SKIPPED_ROUTES,
  type Visitor,
} from "./route-audit/plan";
import { resolveSeedIds } from "./route-audit/seed-ids";

/*
 * AUDIT-01: every address the app can render, opened by the roles that should
 * be able to open it, asserting the four things a page owes whoever lands on
 * it: an answer below 400, one h1, a quiet console and no 5xx behind it.
 *
 * The list of addresses comes from the `app/` directory at run time, so a route
 * added without a thought about roles fails here rather than shipping unvisited.
 *
 * A defect this finds is a queue row and an entry in `route-audit/baseline.ts`,
 * not a fix smuggled into the change that found it.
 */

type RouteReport = {
  route: string;
  problems: string[];
};

/** Console noise that says nothing about the page under test. */
const IGNORED_CONSOLE = [
  // Next's own dev-time chatter and the 404 a switched-off route answers with.
  "Failed to load resource: the server responded with a status of 404",
  "Download the React DevTools",
];

/**
 * Opens an address and answers with its status instead of throwing.
 *
 * ERR_ABORTED is the browser cancelling a navigation another one superseded,
 * which on an App Router page is ordinary; it is retried once and only then
 * reported. Every other failure becomes a problem on that route rather than the
 * end of the walk, because a report covering every address is worth more than
 * stopping at the first one.
 */
async function open(
  page: Page,
  path: string,
): Promise<{ status: number; navigationError?: string }> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      // A redirect issued after the page began streaming arrives as this tag and
      // is followed from the client. Measured before it lands, the heading is the
      // page's on the way out, and the late navigation interrupts the next address.
      if (await page.locator("meta#__next-page-redirect").count()) {
        const from = page.url();
        await page
          .waitForURL((url) => url.href !== from, { timeout: 15_000 })
          .catch(() => {});
      }
      // Then the traffic may stop, so content streamed late is counted; a page
      // that never goes quiet is measured as it is.
      await page
        .waitForLoadState("networkidle", { timeout: 1500 })
        .catch(() => {});
      return { status: response?.status() ?? 0 };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt === 0 && message.includes("ERR_ABORTED")) continue;
      return {
        status: 0,
        navigationError: message.split(String.fromCharCode(10))[0],
      };
    }
  }
  return { status: 0, navigationError: "nie udało się otworzyć" };
}

async function visitAs(page: Page, who: Visitor) {
  if (who === "anonymous") {
    await page.context().clearCookies();
    return;
  }
  await signInAs(page, who as DemoRole);
}

// The suite keeps a trace on failure, which buffers every navigation in memory.
// Over a few hundred of them that outgrows the machine and the run dies before
// it reports anything. The report names the address and what was wrong with it,
// so a trace of the whole walk would not be read anyway.
test.use({ trace: "off" });

test.describe("audit tras", () => {
  // The audit walks a few hundred addresses; the suite's per-test budget is for
  // a spec that walks one.
  test.setTimeout(20 * 60 * 1000);

  test("every route under app/ has a role that visits it", async () => {
    const patterns = scanAppRoutes();
    expect(
      patterns.length,
      "app/ has no pages, so the scan is looking in the wrong place",
    ).toBeGreaterThan(50);

    // buildPlan throws naming any pattern it cannot place, which is the guard:
    // a new route with an unknown dynamic segment fails here.
    const planned = buildPlan(
      patterns,
      Object.fromEntries(PARAM_ID_KEYS.map((key) => [key, "x"])),
    );

    const covered = new Set([
      ...planned.map((route) => route.pattern),
      ...Object.keys(SKIPPED_ROUTES),
    ]);
    const missing = patterns.filter((pattern) => !covered.has(pattern));
    expect(missing, `routes nobody visits: ${missing.join(", ")}`).toEqual([]);
  });

  test("every route responds, has one heading and makes no noise", async ({
    context,
  }) => {
    let page = await context.newPage();
    const { ids, placeholders } = await resolveSeedIds(page);
    if (placeholders.length) {
      // Not a failure: some records are only reachable from inside a dialog, so
      // the audit asks those addresses what they do with a record that is not
      // there. Printed so the reader knows which answers were of that kind.
      console.log(`[audit] bez rekordu z seeda: ${placeholders.join(", ")}`);
    }
    const planned = buildPlan(scanAppRoutes(), ids);

    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];
    const listen = (target: Page) => {
      target.on("console", (message) => {
        if (message.type() !== "error") return;
        if (IGNORED_CONSOLE.some((noise) => message.text().includes(noise)))
          return;
        consoleErrors.push(message.text());
      });
      target.on("pageerror", (error) => pageErrors.push(error.message));
      target.on("response", (response) => {
        if (response.status() >= 500) {
          serverErrors.push(
            `${response.request().method()} ${response.url()} -> ${response.status()}`,
          );
        }
      });
    };
    listen(page);

    const reports: RouteReport[] = [];
    let currentVisitor: Visitor | null = null;

    // Grouped by visitor so the run signs in four times, not once per address.
    const ordered = [...planned].sort((left, right) =>
      left.as.localeCompare(right.as),
    );

    // One tab walking every address grows until the machine runs out; the
    // session lives in the context, so a fresh tab costs nothing but keeps the
    // memory of the pages already visited from piling up.
    let sinceNewPage = 0;

    for (const route of ordered) {
      if (sinceNewPage >= 25) {
        const stale = page;
        page = await context.newPage();
        listen(page);
        await stale.close();
        sinceNewPage = 0;
      }
      sinceNewPage += 1;

      if (route.as !== currentVisitor) {
        await visitAs(page, route.as);
        currentVisitor = route.as;
      }

      const known = KNOWN_ROUTE_FAILURES[failureKey(route.as, route.pattern)];
      if (known) continue;

      consoleErrors.length = 0;
      pageErrors.length = 0;
      serverErrors.length = 0;

      const problems: string[] = [];
      const { status, navigationError } = await open(page, route.path);
      if (navigationError) problems.push(`nawigacja: ${navigationError}`);

      if (route.expect === "disabled") {
        if (status !== 404)
          problems.push(`oczekiwano 404 od proxy, dostano ${status}`);
      } else if (status >= 400) {
        problems.push(`status ${status}`);
      }

      const headings = await page.locator("h1").count();
      if (headings !== 1) problems.push(`nagłówków h1: ${headings}`);
      if (consoleErrors.length)
        problems.push(`konsola: ${consoleErrors.join(" | ")}`);
      if (pageErrors.length)
        problems.push(`nieobsłużone: ${pageErrors.join(" | ")}`);
      if (serverErrors.length)
        problems.push(`API 5xx: ${serverErrors.join(" | ")}`);

      if (problems.length) {
        reports.push({ route: `${route.as} ${route.pattern}`, problems });
      }
    }

    const summary = reports
      .map(
        (report) => `- ${report.route}\n    ${report.problems.join("\n    ")}`,
      )
      .join("\n");
    expect(reports, `\n${summary}\n`).toEqual([]);
  });
});
