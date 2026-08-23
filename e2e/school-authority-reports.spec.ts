import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-LEX-04: the school reaches both art. 27 documents from the operations
// module and can print them. The product generates; the school files.
test("the starosta reports render and print", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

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
