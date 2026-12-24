import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// Regresja kontrastu WCAG AA (axe color-contrast) po fali audytu 2026-07-15:
// tekstowe użycia koloru marki dostały dark-aware token --primary-text,
// a statusowe teksty w jasnym motywie zostały przyciemnione tak, aby
// przechodziły też na washach /10 (badge, wiersze statusów).

async function expectNoColorContrastViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2aa"])
    .analyze();
  const contrast = results.violations.filter(
    (violation) => violation.id === "color-contrast",
  );
  const details = contrast.flatMap((violation) =>
    violation.nodes.slice(0, 5).map((node) => node.html.slice(0, 160)),
  );
  expect(
    contrast,
    `${label}: naruszenia color-contrast:\n${details.join("\n")}`,
  ).toEqual([]);
}

// `/logowanie` in both themes is scanned by `a11y-critical-routes.spec.ts` with a
// wider tag set. Only the school dashboard stays here, it is not on that route list.
test("owner school dashboard has no contrast violations in the dark theme", async ({
  page,
}) => {
  test.setTimeout(60000);
  await signInAs(page, "student");
  const schoolSlug = await firstSchoolSlug(page, "demo tego konta");

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`/szkoly/${schoolSlug}`);
  await page.waitForLoadState("networkidle");
  await expectNoColorContrastViolations(page, "dashboard-szkoly/dark");
});

// QA-DESIGN-037: the NoticeBox description used a fixed muted-foreground
// token instead of the variant's own text color, so the warning tint failed
// AA (4.19:1) in dark mode on this public, unauthenticated route.
test("public mock exam start page has no dark-mode contrast violations", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/egzamin-teoretyczny/start");
  await page.waitForLoadState("networkidle");
  await expectNoColorContrastViolations(page, "egzamin-teoretyczny-start/dark");
});
