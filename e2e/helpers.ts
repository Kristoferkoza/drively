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
    if (message.type() === "error")
      telemetry.consoleErrors.push(message.text());
  });
  page.on("requestfailed", (request: Request) => {
    const errorText = request.failure()?.errorText ?? "failed";
    // ERR_ABORTED means the browser cancelled a request nobody was waiting for
    // any more, which on an App Router page is the normal end of a route
    // prefetch superseded by the navigation that followed it. Counting it makes
    // every spec that clicks through a link flaky. Almost every spec used to
    // filter this out for itself; the guard belongs here, once.
    if (errorText.includes("ERR_ABORTED")) return;
    telemetry.failedRequests.push(
      `${request.method()} ${request.url()} -> ${errorText}`,
    );
  });
  page.on("response", (response) => {
    if (response.status() >= 400) {
      telemetry.failedRequests.push(
        `${response.request().method()} ${response.url()} -> HTTP ${response.status()}`,
      );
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
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual(
    [],
  );
}

/**
 * Opens the school list and answers with the slug of the first school the
 * signed-in account can see. Four specs walked this path by hand, each with its
 * own way of splitting the href, so a route change meant four edits.
 */
export async function firstSchoolSlug(
  page: Page,
  who = "demo",
): Promise<string> {
  await page.goto("/szkoly");
  const href = await page
    .locator('a[href^="/szkoly/"]')
    .first()
    .getAttribute("href");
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

// The formalities tab folds the certificate, the package and the closure while
// the course is still in practice; a spec about them opens the fold first.
export async function expandCourseCompletion(page: Page) {
  const fold = page.getByRole("button", {
    name: /^Zaświadczenie i zamknięcie kursu/,
  });
  if ((await fold.getAttribute("aria-expanded")) === "false") {
    await fold.click();
  }
  await expect(fold).toHaveAttribute("aria-expanded", "true");
}

// Both numbers are whole pixels already, so a difference of one is a scrollbar
// the visitor can drag. The tolerance this carried hid a 0.73px overhang.
export async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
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

// Through the page rather than `page.request`: a production build marks the session cookie
// Secure, and Playwright's own client does not send it over plain http, while the browser does.
export async function fetchAsSignedIn(
  page: Page,
  path: string,
): Promise<{ status: number; contentType: string; text: string }> {
  return page.evaluate(async (target) => {
    const response = await fetch(target, { redirect: "manual" });
    return {
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      text: response.type === "opaqueredirect" ? "" : await response.text(),
    };
  }, path);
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

/** A clerk who prices the offer and sees no money: the price list without finances. */
export const demoPricingClerk = {
  email:
    process.env.DRIVELY_E2E_PRICING_CLERK_EMAIL ?? "office-pricing@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

/** Owner of the seed's fresh school: a panel with nothing in it yet (QA-34). */
export const demoFreshOwner = {
  email: process.env.DRIVELY_E2E_FRESH_OWNER_EMAIL ?? "owner-new@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

export const FRESH_SCHOOL_SLUG = "warszawa-czysta-karta";

/** A learner whose automatic B course waits on an instructor change proposal. */
export const demoPaperwork = {
  email: process.env.DRIVELY_E2E_PAPERWORK_EMAIL ?? "paperwork@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

/** A learner with a manual theory grant no spec revokes, unlike the student's. */
export const demoTheoryHeavy = {
  email:
    process.env.DRIVELY_E2E_THEORY_HEAVY_EMAIL ?? "theory-heavy@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

/** A graduate: the B course closed as completed after a passed state exam. */
export const demoPassed = {
  email: process.env.DRIVELY_E2E_PASSED_EMAIL ?? "passed@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

/** The platform's payment desk: the complaint queue and its refund decisions. */
export const demoPaymentsStaff = {
  email:
    process.env.DRIVELY_E2E_PAYMENTS_STAFF_EMAIL ??
    "payments-staff@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

/**
 * How long a panel mutation may take to come back before a test calls it broken.
 *
 * Measured on 2026-09-13 against the theory-access dialog, which is the same
 * round trip the other panel dialogs make. One worker: it closes in 1.8 to
 * 2.2 s. The configured three, sharing one local backend: 6.6 to 8.8 s, six
 * samples each, and it closed every single time. Playwright's own 5 s
 * assertion budget sits between those two numbers, which is the whole reason
 * these specs failed about every other full run while passing alone.
 *
 * So the budget belongs to the stack, not to the default: this is the worst
 * measured answer with room to spare. Raise it only against a fresh
 * measurement, and if a mutation ever needs more than this, that is a defect
 * worth a row rather than a bigger number here.
 */
export const PANEL_MUTATION_TIMEOUT = 20_000;
