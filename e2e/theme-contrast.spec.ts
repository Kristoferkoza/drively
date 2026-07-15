import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { demoStudent } from "./helpers";

// Regresja kontrastu WCAG AA (axe color-contrast) po fali audytu 2026-07-15:
// tekstowe użycia koloru marki dostały dark-aware token --primary-text,
// a statusowe teksty w jasnym motywie zostały przyciemnione tak, aby
// przechodziły też na washach /10 (badge, wiersze statusów).

async function expectNoColorContrastViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
  const contrast = results.violations.filter((violation) => violation.id === "color-contrast");
  const details = contrast.flatMap((violation) =>
    violation.nodes.slice(0, 5).map((node) => node.html.slice(0, 160)),
  );
  expect(contrast, `${label}: naruszenia color-contrast:\n${details.join("\n")}`).toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  test(`logowanie bez naruszeń kontrastu (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/logowanie");
    await page.waitForLoadState("networkidle");
    await expectNoColorContrastViolations(page, `logowanie/${theme}`);
  });
}

test("dashboard szkoły właściciela bez naruszeń kontrastu w ciemnym motywie", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/logowanie");
  await page.getByRole("textbox", { name: "Adres e-mail" }).fill("owner@drively.com");
  await page.getByRole("textbox", { name: "Hasło" }).fill(demoStudent.password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), { timeout: 20000 });

  await page.goto("/szkoly");
  const href = await page.locator('a[href^="/szkoly/"]').first().getAttribute("href");
  const schoolUuid = href?.split("/")[2];
  expect(schoolUuid, "brak szkoły demo właściciela").toBeTruthy();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`/szkoly/${schoolUuid}`);
  await page.waitForLoadState("networkidle");
  await expectNoColorContrastViolations(page, "dashboard-szkoly/dark");
});
