import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { hasHorizontalOverflow, trackPageTelemetry } from "./helpers";

// The landing, which is the whole public canonical flow in the pilot: the
// school search that used to follow it is switched off (SCOPE-01) and asserted
// gone in pilot-scope.spec.ts. Guards against white screens, console errors,
// failed requests, horizontal overflow, and critical accessibility violations.

test("home page renders without console or network errors", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  const response = await page.goto("/");
  expect(response?.status()).toBeLessThan(400);
  await expect(page.locator("body")).not.toBeEmpty();
  await expect(page).toHaveTitle(/.+/);
  expect(
    telemetry.consoleErrors,
    `Błędy konsoli:\n${telemetry.consoleErrors.join("\n")}`,
  ).toEqual([]);
  expect(
    telemetry.failedRequests,
    `Nieudane requesty:\n${telemetry.failedRequests.join("\n")}`,
  ).toEqual([]);
});

for (const viewport of [
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  // 1024 to próg, przy którym nawigacja landingu wraca do nagłówka (lg),
  // najciaśniejszy punkt po naprawie overflow, więc pilnujemy go osobno.
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
]) {
  test(`home page has no horizontal overflow @ ${viewport.name}`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(
      await hasHorizontalOverflow(page),
      `Poziomy overflow przy ${viewport.width}px`,
    ).toBe(false);
  });
}

test("home page has no critical accessibility violations", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).analyze();
  const critical = results.violations.filter(
    (violation) => violation.impact === "critical",
  );
  expect(
    critical,
    `Krytyczne naruszenia axe:\n${critical.map((violation) => `${violation.id}: ${violation.help}`).join("\n")}`,
  ).toEqual([]);
});
