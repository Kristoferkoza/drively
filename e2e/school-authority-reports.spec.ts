import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-LEX-04: the school reaches both art. 27 documents from the operations
// module and can print them. The product generates; the school files.
//
// Pkt 3 and pkt 4 reports (internal exam dates, completed participants' data)
// were removed under QA-PRAWO-001: both provisions are repealed in the
// current consolidated text, and pkt 4 additionally disclosed a graduate's
// PESEL, date and place of birth and address to the starosta without a valid
// legal basis.
test("the starosta reports render and print", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/operacje/zgloszenia");

  await expect(page.getByText("Zgłoszenia do starosty")).toBeVisible();
  await expect(page.getByText("art. 27 ust. 1 pkt 1")).toBeVisible();
  // The template line is the paper's, not the screen's.
  await expect(page.getByText(/układ roboczy/).first()).toBeHidden();

  // L26-LEX-03: the annual report, due 31 January for the previous year.
  await expect(page.getByText("art. 27 ust. 1 pkt 6")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Roczne sprawozdanie/ }),
  ).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: /Drukuj/ })).toBeHidden();
  await expect(page.getByText(/układ roboczy/).first()).toBeVisible();

  // QA-DESIGN-023: the annual report's last column used to clip at the A4
  // printable width (688px after the 14mm @page margin) because the
  // container's on-screen scroll has nothing to scroll on paper.
  await page.setViewportSize({ width: 688, height: 1200 });
  const lastColumn = page
    .getByRole("columnheader", { name: "W tym przerwane" })
    .first();
  const box = await lastColumn.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x + box!.width).toBeLessThanOrEqual(688);

  expectNoPageErrors(telemetry);
});

test("the participants report names its intake, or warns that it cannot be filed", async ({
  page,
}) => {
  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/operacje/zgloszenia");
  await expect(page.getByText("Wybierz początek naboru")).toBeVisible();

  await page.goto(
    "/szkoly/warszawa-autowera/operacje/zgloszenia?naborOd=2026-09-01",
  );
  await expect(page.getByText("Wybierz początek naboru")).toBeHidden();
  await expect(page.getByText(/Nabór od/)).toContainText("01.09.2026");

  // ANL-03: the page passes the intake's end to the report; which courses it keeps is the backend test's.
  await page.goto(
    "/szkoly/warszawa-autowera/operacje/zgloszenia?naborOd=2026-09-01&naborDo=2026-09-30",
  );
  await expect(page.getByText(/Nabór od/)).toContainText("do 30.09.2026");
  await expect(page.getByRole("button", { name: "Do dnia" })).toBeEnabled();
});

test("the annual report names its full deadline and lets the office pick the running year", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const thisYear = new Date().getFullYear();

  await page.goto("/szkoly/warszawa-autowera/operacje/zgloszenia");
  await expect(
    page.getByText(`rok ${thisYear - 1} · termin złożenia: 31.01.${thisYear}`),
  ).toBeVisible();

  await page.getByRole("combobox", { name: "Rok sprawozdania" }).click();
  await page.getByRole("option", { name: String(thisYear) }).click();
  await page.waitForURL(new RegExp(`[?&]rok=${thisYear}`));
  await expect(
    page.getByText(`rok ${thisYear} · termin złożenia: 31.01.${thisYear + 1}`),
  ).toBeVisible();
});
