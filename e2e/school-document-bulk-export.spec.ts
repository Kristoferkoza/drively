import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-DOC-09: the count comes first and the documents second, which is the
// whole point of the preview. This walks that order in a real browser.
test("the bulk export shows the count first and the documents on request", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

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
  // The full list is shown, so the button that asks for it has nothing left to do.
  await expect(fullList).toBeHidden();

  expectNoPageErrors(telemetry);
});
