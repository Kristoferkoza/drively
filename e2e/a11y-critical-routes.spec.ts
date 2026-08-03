import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Cookie, type Page } from "@playwright/test";

import { KNOWN_A11Y_VIOLATIONS, violationKey } from "./a11y-baseline";
import { demoOwner, demoStudent } from "./helpers";

/**
 * L26-DOST-01 slice 1/2: the twelve routes that carry the product, scanned in
 * both themes, failing on `critical` and `serious`.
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
const API_URL = process.env.DRIVELY_API_URL ?? "http://127.0.0.1:8000";

interface CriticalRoute {
  id: string;
  path: string | ((context: RouteContext) => string);
  as: "anonymous" | "student" | "owner";
}

interface RouteContext {
  schoolSlug: string;
  offerUuid: string;
  courseUuid: string;
  citySlug: string;
}

// Twelve routes, chosen as the ones a school and a learner cannot work without.
// Public discovery first, then the learner's own surfaces, then the panel views
// that the office sits in all day.
const CRITICAL_ROUTES: CriticalRoute[] = [
  { id: "wyszukiwarka-publiczna", path: "/szkoly-jazdy", as: "anonymous" },
  {
    id: "profil-szkoly-publiczny",
    path: ({ citySlug, schoolSlug }) =>
      `/szkoly-jazdy/${citySlug}/${schoolSlug}`,
    as: "anonymous",
  },
  { id: "logowanie", path: "/logowanie", as: "anonymous" },
  { id: "wyszukiwarka-panel", path: "/wyszukiwarka/szkoly", as: "student" },
  {
    id: "oferta-kursu",
    path: ({ offerUuid }) => `/wyszukiwarka/kursy/${offerUuid}`,
    as: "student",
  },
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

async function login(page: Page, email: string, password: string) {
  await page.goto("/logowanie");
  await page.getByRole("textbox", { name: "Adres e-mail" }).fill(email);
  await page.getByRole("textbox", { name: "Hasło" }).fill(password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), {
    timeout: 20000,
  });
}

async function resolveContext(page: Page): Promise<RouteContext> {
  await login(page, demoOwner.email, demoOwner.password);

  await page.goto("/szkoly");
  const schoolHref = await page
    .locator('a[href^="/szkoly/"]')
    .first()
    .getAttribute("href");
  const schoolSlug = schoolHref?.split("/")[2] ?? "";
  expect(schoolSlug, "brak szkoły demo właściciela").toBeTruthy();

  await page.goto(`/szkoly/${schoolSlug}/kursanci`);
  const courseHref = await page
    .locator(`a[href^="/szkoly/${schoolSlug}/kursanci/"]`)
    .first()
    .getAttribute("href");
  const courseUuid = courseHref?.split("/")[4] ?? "";
  expect(courseUuid, "brak kursanta demo w szkole").toBeTruthy();

  // The offer identifier comes from the API, not from clicking through the
  // search: public listings are prerendered with `revalidate`, so an image built
  // without a backend serves an empty page for the whole window and the scan
  // would fail on the fixture rather than on the product.
  const response = await page.request.get(
    `${API_URL}/api/v1/schools/public/by-slug/${schoolSlug}/`,
  );
  expect(
    response.ok(),
    `publiczne dane szkoły ${schoolSlug} nieosiągalne`,
  ).toBe(true);
  const school = (await response.json()) as {
    citySlug?: string;
    courses?: { uuid?: string }[];
  };
  const offerUuid = school.courses?.[0]?.uuid ?? "";
  const citySlug = school.citySlug ?? "warszawa";

  return { schoolSlug, courseUuid, offerUuid, citySlug };
}

test.describe("skan dostępności tras krytycznych", () => {
  // Twenty-four scans behind two logins is not a fast test, and pretending
  // otherwise only produces flakes. Deliberately NOT serial: one route failing
  // must not hide what the other eleven look like, which is the whole point of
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
    expect(context.offerUuid, "brak oferty kursu w danych szkoły").toBeTruthy();
    // The owner is already logged in from resolving the context.
    sessions.owner = await page.context().cookies();
    await page.close();

    // One login per role, kept as cookies. Logging in inside each of the
    // twenty-four scans walked straight into the auth throttle and produced
    // timeouts that said nothing about accessibility.
    const studentPage = await browser.newPage();
    await login(studentPage, demoStudent.email, demoStudent.password);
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
