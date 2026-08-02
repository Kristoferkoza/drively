import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-DOC-09: the count comes first and the documents second, which is the
// whole point of the preview. This walks that order in a real browser.
test("the bulk export shows the count first and the documents on request", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/kursanci/eksport");

  await expect(
    page.getByRole("heading", { name: "Eksport dokumentów" }),
  ).toBeVisible();
  // The preview states how much there is before anything is generated, and it
  // says it in Polish that survives the preposition ("w 2 kursach").
  await expect(
    page.getByText(/\d+ dokument\S* w \d+ kurs(ie|ach)/),
  ).toBeVisible();

  const fullList = page.getByRole("button", { name: "Pokaż pełną listę" });
  await expect(fullList).toBeEnabled();
  await fullList.click();
  await page.waitForURL(/pelny=1/);
  await expect(fullList).toBeDisabled();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
