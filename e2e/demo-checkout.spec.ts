import { expect, test } from "@playwright/test";

import { demoStudent, trackPageTelemetry } from "./helpers";

// L26-RUN-01 slice 4/4: the third thing the acceptance run has to pass, and the
// only one nothing covered. Landing and search are in public-smoke, login is in
// logged-in-smoke; buying something was checked by hand or not at all.
//
// It runs against whatever DRIVELY_WEB_URL points at, which is how the same
// spec proves a development build and a production image: the flow is the
// product's, not the stack's.
test("kursant demo kupuje dostęp do teorii i widzi potwierdzenie", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.getByRole("textbox", { name: "Adres e-mail" }).fill(demoStudent.email);
  await page.getByRole("textbox", { name: "Hasło" }).fill(demoStudent.password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL(/strona-glowna/, { timeout: 20000 });

  await page.goto("/platnosci/cennik");
  const buyButton = page.getByRole("button", { name: "Kup dostęp do teorii" });
  await expect(buyButton).toBeVisible();

  // Consent is a gate, not decoration: the button stays disabled until it is
  // ticked, and the backend refuses a checkout without it either way.
  await expect(buyButton).toBeDisabled();
  await page.locator("button[role=checkbox]").first().click();
  await expect(buyButton).toBeEnabled();

  await buyButton.click();

  // The demo operator answers immediately, so the redirect lands on our own
  // status page. A real operator would send the browser to its own domain,
  // which is why this waits for the status route rather than for a success
  // message on the page it started from.
  await page.waitForURL(/\/platnosci\/[0-9a-f-]{36}/, { timeout: 20000 });
  await expect(
    page.getByText("Płatność zakończona sukcesem"),
  ).toBeVisible({ timeout: 20000 });

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("401") && !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
