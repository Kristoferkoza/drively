import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-LEX-04: the school reaches both art. 27 documents from the operations
// module and can print them. The product generates; the school files.
test("the starosta reports render and print", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/operacje/zgloszenia");

  await expect(page.getByText("Zgłoszenia do starosty")).toBeVisible();
  await expect(page.getByText("art. 27 ust. 1 pkt 1")).toBeVisible();
  await expect(page.getByText("art. 27 ust. 1 pkt 3")).toBeVisible();
  await expect(page.getByText("art. 27 ust. 1 pkt 4")).toBeVisible();

  // The pkt 4 section is about deadlines, so it has to name one rather than
  // leaving the school to count days from the closing date.
  await expect(
    page.getByRole("heading", { name: "Dane uczestników po zakończeniu kursu" }),
  ).toBeVisible();
  await expect(page.getByText(/pozostało \d+ dni|po terminie/).first()).toBeVisible();
  await expect(page.getByText(/układ roboczy/).first()).toBeVisible();

  // L26-LEX-03: the annual report, due 31 January for the previous year.
  await expect(page.getByText("art. 27 ust. 1 pkt 6")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Roczne sprawozdanie/ }),
  ).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: /Drukuj/ })).toBeHidden();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
