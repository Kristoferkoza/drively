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

/**
 * Distinct hrefs that end in `/<segment>/<uuid>`, in page order.
 *
 * By the uuid, not by position: these lists carry their own tab links
 * (`/kursanci/eksport` and friends) and picking one of those lands on a page
 * with none of the controls under test on it. Matched on the segment rather
 * than on the start of the href, because a student link is nested under the
 * school (`/szkoly/<slug>/kursanci/<uuid>`) while a course link is not.
 */
export async function entityLinks(page: Page, segment: string) {
  return page
    .locator(`a[href*="/${segment}/"]`)
    .evaluateAll(
      (links, pattern) => [
        ...new Set(
          links
            .map((link) => link.getAttribute("href") ?? "")
            .filter((value) => new RegExp(pattern).test(value)),
        ),
      ],
      `/${segment}/[0-9a-f-]{36}$`,
    );
}

// Both numbers are whole pixels already, so a difference of one is a scrollbar
// the visitor can drag. The tolerance this carried hid a 0.73px overhang.
export async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

/**
 * Signs in through the login form and waits for the app to take over. The
 * stored sessions of the three demo roles cover most specs; this is for the
 * one-off accounts whose state a spec needs (a fresh account, a learner with
 * theory access, an account that still owes a consent).
 */
export async function signInWithCredentials(
  page: Page,
  { email, password }: { email: string; password: string },
): Promise<void> {
  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), {
    timeout: 30000,
  });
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

/** The narrow office role: reads a lot, manages documents, owns no module. */
export const demoOffice = {
  email: process.env.DRIVELY_E2E_OFFICE_EMAIL ?? "school-office@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

/** Owner of the seed's fresh school: a panel with nothing in it yet (QA-34). */
export const demoFreshOwner = {
  email: process.env.DRIVELY_E2E_FRESH_OWNER_EMAIL ?? "owner-new@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

export const FRESH_SCHOOL_SLUG = "warszawa-czysta-karta";

/**
 * Submits a form whose server action revalidates the current route, with the
 * action's response fetched by the test runner and handed to the page in one
 * piece.
 *
 * QA-33: on a production build such an action answers 200 within a second,
 * with the revalidated tree and the success state in the body, and React
 * sometimes never settles the pending state, so the dialog stays on its spinner
 * and the toast never comes. Measured with a probe: the same bytes delivered
 * whole settle within a second, every time. That is a real defect for the
 * office and it has its own row with the reproduction; the gate must neither
 * hang on it nor pretend it is not there. So the response is read here, which
 * is also what proves the action answered, and the specs keep asserting what a
 * user sees afterwards; the body comes back for a spec that wants to read the
 * state in it. Delete this helper when QA-33 closes: every caller then submits
 * directly, and nothing else changes.
 */
export async function submitRevalidatingAction(
  page: Page,
  submit: () => Promise<void>,
): Promise<string> {
  // Next posts a server action to the page it runs on.
  const actionUrl = page.url();
  let body = "";
  const isAction = (url: URL) => url.href === actionUrl;
  await page.route(isAction, async (route) => {
    const request = route.request();
    if (request.method() !== "POST" || !("next-action" in request.headers())) {
      return route.continue();
    }
    const response = await route.fetch();
    body = await response.text();
    await route.fulfill({ response, body });
  });
  try {
    await submit();
    await expect
      .poll(() => body.length, { message: "the server action answered", timeout: 20000 })
      .toBeGreaterThan(0);
  } finally {
    await page.unroute(isAction);
  }
  return body;
}
