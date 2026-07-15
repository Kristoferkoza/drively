import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { demoStudent } from "./helpers";

// Regresje a11y naprawione w fali audytu 2026-07-15: skip link (WCAG 2.4.1),
// semantyka osi czasu kalendarza (aria-required-children na role="grid"),
// aria-invalid na polach checkbox/switch (aria-allowed-attr) i fokusowalność
// poziomo przewijalnych tabel (scrollable-region-focusable).

async function login(page: Page, email: string, password: string) {
  await page.goto("/logowanie");
  await page.getByRole("textbox", { name: "Adres e-mail" }).fill(email);
  await page.getByRole("textbox", { name: "Hasło" }).fill(password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), { timeout: 20000 });
}

test("skip link jest pierwszym fokusowalnym elementem i przenosi fokus do treści", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Przejdź do treści" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main-content")).toBeFocused();
});

test("kalendarz kursanta bez krytycznych naruszeń axe (semantyka osi czasu)", async ({ page }) => {
  await login(page, demoStudent.email, demoStudent.password);
  await page.goto("/kalendarz");
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const critical = results.violations.filter((violation) => violation.impact === "critical");
  expect(
    critical,
    `Krytyczne naruszenia axe:\n${critical.map((violation) => `${violation.id}: ${violation.help}`).join("\n")}`,
  ).toEqual([]);
});

test("edytor dostępności instruktora nie ustawia aria-invalid na przełącznikach bez błędu", async ({ page }) => {
  // Logowanie + pełny skan axe na dev serwerze bywa wolniejsze niż domyślne 30 s.
  test.setTimeout(60000);
  await login(page, "instructor@drively.com", demoStudent.password);
  await page.goto("/szkoly");
  const schoolLink = page.locator('a[href^="/szkoly/"]').first();
  const href = await schoolLink.getAttribute("href");
  const schoolUuid = href?.split("/")[2];
  expect(schoolUuid, "brak szkoły demo instruktora").toBeTruthy();

  await page.goto(`/szkoly/${schoolUuid}/szkola/moj-grafik`);
  await page.waitForLoadState("networkidle");
  const switchesWithAriaInvalid = page.locator('[role="switch"][aria-invalid], [role="checkbox"][aria-invalid]');
  expect(await switchesWithAriaInvalid.count()).toBe(0);

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const allowedAttr = results.violations.filter((violation) => violation.id === "aria-allowed-attr");
  expect(
    allowedAttr,
    `aria-allowed-attr:\n${allowedAttr.map((violation) => violation.nodes[0]?.target?.join(" ") ?? "").join("\n")}`,
  ).toEqual([]);
});

test("poziomo przewijalna tabela płatności szkoły jest osiągalna klawiaturą", async ({ page }) => {
  // Logowanie + pełny skan axe na dev serwerze bywa wolniejsze niż domyślne 30 s.
  test.setTimeout(60000);
  await login(page, "owner@drively.com", demoStudent.password);
  await page.goto("/szkoly");
  const href = await page.locator('a[href^="/szkoly/"]').first().getAttribute("href");
  const schoolUuid = href?.split("/")[2];
  expect(schoolUuid, "brak szkoły demo właściciela").toBeTruthy();

  await page.goto(`/szkoly/${schoolUuid}/finanse/platnosci`);
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const scrollable = results.violations.filter((violation) => violation.id === "scrollable-region-focusable");
  expect(
    scrollable,
    `scrollable-region-focusable:\n${scrollable.map((violation) => violation.nodes[0]?.target?.join(" ") ?? "").join("\n")}`,
  ).toEqual([]);
});
