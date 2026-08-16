import { expect } from "@playwright/test";
import type { ConsoleMessage, Page, Request } from "@playwright/test";

export type PageTelemetry = {
  consoleErrors: string[];
  failedRequests: string[];
};

// Collects console errors and failed/5xx-4xx requests for assertions in smoke
// specs. Attach before the first navigation.
export function trackPageTelemetry(page: Page): PageTelemetry {
  const telemetry: PageTelemetry = { consoleErrors: [], failedRequests: [] };
  page.on("console", (message: ConsoleMessage) => {
    if (message.type() === "error") telemetry.consoleErrors.push(message.text());
  });
  page.on("requestfailed", (request: Request) => {
    const errorText = request.failure()?.errorText ?? "failed";
    // ERR_ABORTED means the browser cancelled a request nobody was waiting for
    // any more, which on an App Router page is the normal end of a route
    // prefetch superseded by the navigation that followed it. Counting it makes
    // every spec that clicks through a link flaky. Almost every spec used to
    // filter this out for itself; the guard belongs here, once.
    if (errorText.includes("ERR_ABORTED")) return;
    telemetry.failedRequests.push(`${request.method()} ${request.url()} -> ${errorText}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400) {
      telemetry.failedRequests.push(`${response.request().method()} ${response.url()} -> HTTP ${response.status()}`);
    }
  });
  return telemetry;
}

/**
 * Asserts the page finished without shouting: no console error, no failed or
 * 4xx/5xx request.
 *
 * Thirty two specs closed with these two assertions and re-filtered
 * `ERR_ABORTED` first, which `trackPageTelemetry` had already dropped. A filter
 * that removes nothing still tells the next reader that the noise is expected
 * here, so it belongs nowhere. Pass `allow` for a spec where a failing request
 * is the subject, such as an anonymous call that must answer 401.
 */
export function expectNoPageErrors(
  telemetry: PageTelemetry,
  { allow = [] }: { allow?: string[] } = {},
): void {
  const failures = telemetry.failedRequests.filter(
    (entry) => !allow.some((expected) => entry.includes(expected)),
  );

  expect(failures, failures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
}

/**
 * Opens the school list and answers with the slug of the first school the
 * signed-in account can see. Four specs walked this path by hand, each with its
 * own way of splitting the href, so a route change meant four edits.
 */
export async function firstSchoolSlug(page: Page, who = "demo"): Promise<string> {
  await page.goto("/szkoly");
  const href = await page.locator('a[href^="/szkoly/"]').first().getAttribute("href");
  const slug = href?.split("/")[2] ?? "";

  expect(slug, `brak szkoły ${who}`).toBeTruthy();
  return slug;
}

export async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

// Committed demo credentials from apps/backend/apps/common/demo_seed/constants.py.
// These are public seed data for local environments, not secrets.
export const demoStudent = {
  email: process.env.DRIVELY_E2E_EMAIL ?? "student@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

export const demoOwner = {
  email: process.env.DRIVELY_E2E_OWNER_EMAIL ?? "owner@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

export const demoInstructor = {
  email: process.env.DRIVELY_E2E_INSTRUCTOR_EMAIL ?? "instructor@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};
