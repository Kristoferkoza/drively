import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Cookie, type Page } from "@playwright/test";

import { KNOWN_A11Y_VIOLATIONS, violationKey } from "./a11y-baseline";
import { signInAs } from "./auth-state";
import { settledOutline } from "./heading-outline";
import { firstSchoolSlug } from "./helpers";

/**
 * L26-DOST-01 slice 1/2: the routes that carry the product, scanned in both
 * themes, failing on `critical` and `serious`. Twelve until SCOPE-01 switched
 * the catalogue and the search off for the pilot; the eight that stay are the
 * ones a school and a learner cannot work without.
 *
 * What existed before was a scan of two routes filtered to `impact === critical`,
 * which let every `serious` violation through on purpose, and a one-off audit of
 * 133 routes that could not catch a regression because nothing re-ran it.
 *
 * Both themes, because half of this product's contrast problems have only ever
 * appeared in one of them: a token that passes on white can fail on the dark
 * surface and the other way round.
 */

const THEMES = ["light", "dark"] as const;

interface CriticalRoute {
  id: string;
  path: string | ((context: RouteContext) => string);
  as: "anonymous" | "student" | "owner";
}

interface RouteContext {
  schoolSlug: string;
  courseUuid: string;
}

// The way in first, then the learner's own surfaces, then the panel views that
// the office sits in all day.
const CRITICAL_ROUTES: CriticalRoute[] = [
  { id: "logowanie", path: "/logowanie", as: "anonymous" },
  { id: "checkout-cennik", path: "/platnosci/cennik", as: "student" },
  { id: "kalendarz-kursanta", path: "/kalendarz", as: "student" },
  {
    id: "kalendarz-szkoly",
    path: ({ schoolSlug }) => `/szkoly/${schoolSlug}/lekcje/kalendarz`,
    as: "owner",
  },
  {
    id: "skrzynka-operacyjna",
    path: ({ schoolSlug }) => `/szkoly/${schoolSlug}/operacje`,
    as: "owner",
  },
  {
    id: "karta-kursanta",
    path: ({ schoolSlug, courseUuid }) =>
      `/szkoly/${schoolSlug}/kursanci/${courseUuid}/podsumowanie`,
    as: "owner",
  },
  {
    id: "dokumentacja-szkolenia",
    path: ({ schoolSlug, courseUuid }) =>
      `/szkoly/${schoolSlug}/kursanci/${courseUuid}/formalnosci`,
    as: "owner",
  },
  {
    id: "analityka-szkoly",
    path: ({ schoolSlug }) => `/szkoly/${schoolSlug}/analityka`,
    as: "owner",
  },
];

async function resolveContext(page: Page): Promise<RouteContext> {
  await signInAs(page, "owner");
  const schoolSlug = await firstSchoolSlug(page, "demo właścicielki");

  await page.goto(`/szkoly/${schoolSlug}/kursanci`);
  const courseHref = await page
    .locator(`a[href^="/szkoly/${schoolSlug}/kursanci/"]`)
    .first()
    .getAttribute("href");
  const courseUuid = courseHref?.split("/")[4] ?? "";
  expect(courseUuid, "brak kursanta demo w szkole").toBeTruthy();

  return { schoolSlug, courseUuid };
}

test.describe("skan dostępności tras krytycznych", () => {
  // Sixteen scans behind two logins is not a fast test, and pretending
  // otherwise only produces flakes. Deliberately NOT serial: one route failing
  // must not hide what the other seven look like, which is the whole point of
  // a scan that has to produce a complete picture.
  test.describe.configure({ timeout: 240000 });

  let context: RouteContext;
  const sessions: Record<"student" | "owner", Cookie[]> = {
    student: [],
    owner: [],
  };

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    context = await resolveContext(page);
    // The owner is already logged in from resolving the context.
    sessions.owner = await page.context().cookies();
    await page.close();

    // One login per role, kept as cookies. Logging in inside each of the
    // scans walked straight into the auth throttle and produced
    // timeouts that said nothing about accessibility.
    const studentPage = await browser.newPage();
    await signInAs(studentPage, "student");
    sessions.student = await studentPage.context().cookies();
    await studentPage.close();
  });

  for (const route of CRITICAL_ROUTES) {
    for (const theme of THEMES) {
      test(`${route.id} (${theme})`, async ({ page }) => {
        if (route.as !== "anonymous") {
          await page.context().addCookies(sessions[route.as]);
        }

        await page.emulateMedia({ colorScheme: theme });
        const path =
          typeof route.path === "function" ? route.path(context) : route.path;
        const response = await page.goto(path);
        expect(response?.status(), `${path} nie odpowiedział`).toBeLessThan(
          400,
        );
        await page.waitForLoadState("networkidle");

        // QA-39: axe files `heading-order` under best-practice rather than
        // WCAG, so the tag filter below drops it and an h1 regressing to an h3
        // passed every gate. The outline is asserted here, on the routes this
        // scan already walks, through the same helper `heading-outline.spec.ts`
        // uses: it waits for the h1 first, so a heading that arrives with
        // hydration is a slow page rather than a reported regression. The
        // assertion is soft, so the scan below still runs and the route's whole
        // picture comes out of one run.
        await settledOutline(page, `${route.id} (${theme})`);

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();

        // `serious` is in, and that is the whole point of this row: the previous
        // scan filtered to `critical` only, which is a gate that agrees with
        // everything short of a blocker.
        const blocking = results.violations.filter(
          (violation) =>
            violation.impact === "critical" || violation.impact === "serious",
        );
        const unexpected = blocking.filter(
          (violation) =>
            !KNOWN_A11Y_VIOLATIONS.has(
              violationKey(route.id, theme, violation.id),
            ),
        );

        const detail = unexpected
          .map((violation) => {
            const nodes = violation.nodes
              .slice(0, 3)
              .map((node) => `      ${node.html.slice(0, 140)}`)
              .join("\n");
            return `  ${violation.impact} ${violation.id}: ${violation.help}\n${nodes}`;
          })
          .join("\n");

        expect(
          unexpected.map((violation) =>
            violationKey(route.id, theme, violation.id),
          ),
          `Nowe naruszenia na ${route.id}/${theme}:\n${detail}\n` +
            "Napraw je albo, jeśli świadomie zostają na później, dopisz klucz do " +
            "e2e/a11y-baseline.ts razem z powodem w opisie PR-a.",
        ).toEqual([]);
      });
    }
  }
});
