import { expect, test } from "@playwright/test";

// QA-03: the public pages stay inside the audit's performance budget. The
// largest element paints within 2.5 s and no single task blocks the main thread
// longer than 200 ms. Measured in the lab, on the production bundle at
// localhost, without CPU or network throttling, so the numbers are optimistic;
// the budget is here to catch the pathological cases the audit found (a map
// tile from a third-party CDN painting as the largest element at 5 s, a school
// logo served at full size past the image pipeline), not to model a phone on
// 3G. A route the pilot switched off (SCOPE-01) answers 404 and is skipped, not
// failed, so the check covers it again the day its module flag returns.

// One page at a time: the budget is a measurement, and three workers loading
// three pages at once on one machine turn an 80 ms hydration into a 200 ms one
// (seen on 2026-09-06). Run the file alone (`pnpm nx perf web`) for honest
// numbers; inside the full suite, other files still compete for the CPU.
test.describe.configure({ mode: "default" });

const LCP_BUDGET_MS = 2500;
const LONG_TASK_BUDGET_MS = 200;

const PUBLIC_ROUTES = [
  "/",
  "/dla-szkol-jazdy",
  "/egzamin-teoretyczny",
  "/regulamin",
  "/polityka-prywatnosci",
  "/licencje",
  "/logowanie",
  "/rejestracja",
];

// Switched off in the pilot behind their module flags: the school search with
// its map, and the driver zone guide with the ODTJ map. Both carried the
// audit's defects. Only these may answer 404 and be skipped; an always-on
// route that starts answering 404 is a failure, not a skip.
const SWITCHED_OFF_ROUTES = [
  "/szkoly-jazdy",
  "/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach",
];

type PerformanceSample = {
  lcp: number | null;
  longestTask: number;
  longTasks: number;
};

declare global {
  interface Window {
    __drivelyPerformance?: PerformanceSample;
  }
}

// Installed before any page script runs: `buffered` replays what the browser
// already recorded, but an observer created after hydration would still miss
// the LCP candidate if the entry buffer had been trimmed, and a long task that
// ran before the observer existed is exactly the one worth catching.
const installPerformanceObservers = () => {
  const sample: PerformanceSample = { lcp: null, longestTask: 0, longTasks: 0 };
  window.__drivelyPerformance = sample;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) sample.lcp = entry.startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      sample.longTasks += 1;
      sample.longestTask = Math.max(sample.longestTask, entry.duration);
    }
  }).observe({ type: "longtask", buffered: true });
};

async function measure(
  page: import("@playwright/test").Page,
  route: string,
  { mayBeSwitchedOff = false } = {},
) {
  await page.addInitScript(installPerformanceObservers);
  const response = await page.goto(route);
  test.skip(
    mayBeSwitchedOff && response?.status() === 404,
    `Route switched off in the pilot: ${route}`,
  );
  expect(response?.status(), `HTTP status for ${route}`).toBeLessThan(400);
  await page.waitForLoadState("networkidle");
  // The last candidate is final once nothing else paints; give hydration and
  // late images a moment to report before reading.
  await page.waitForTimeout(500);
  const sample = await page.evaluate(() => window.__drivelyPerformance);
  expect(sample, "performance observers were installed").toBeDefined();
  const measured = sample as PerformanceSample;
  // The numbers are the point of this spec, so they travel with the result
  // (HTML and JSON reports) instead of vanishing behind a green tick.
  test.info().annotations.push({
    type: "performance",
    description: `${route}: LCP ${Math.round(measured.lcp ?? -1)} ms, longest task ${Math.round(measured.longestTask)} ms, ${measured.longTasks} long task(s)`,
  });
  return measured;
}

const expectWithinBudget = (sample: PerformanceSample, label: string) => {
  expect(sample.lcp, `LCP for ${label} was recorded`).not.toBeNull();
  expect(sample.lcp ?? 0, `LCP for ${label} (ms)`).toBeLessThanOrEqual(
    LCP_BUDGET_MS,
  );
  expect(
    sample.longestTask,
    `longest task for ${label} (ms), ${sample.longTasks} long task(s)`,
  ).toBeLessThanOrEqual(LONG_TASK_BUDGET_MS);
};

for (const route of PUBLIC_ROUTES) {
  test(`${route} stays within the LCP and long-task budget`, async ({
    page,
  }) => {
    expectWithinBudget(await measure(page, route), route);
  });
}

for (const route of SWITCHED_OFF_ROUTES) {
  test(`${route} stays within the budget once its flag returns`, async ({
    page,
  }) => {
    expectWithinBudget(
      await measure(page, route, { mayBeSwitchedOff: true }),
      route,
    );
  });
}

test("the landing stays within budget on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  expectWithinBudget(await measure(page, "/"), "/ at 390px");
});
