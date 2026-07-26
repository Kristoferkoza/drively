import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-TEO-03: the course's theory schedule is a document the school can print.
// The route is reached the way a user reaches it — from the student's card.
test("the theory schedule renders as a printable document", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/kursanci");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/harmonogram-teorii`);

  await expect(
    page.getByRole("heading", { name: "Harmonogram zajęć teoretycznych", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("art. 27 ust. 1 pkt 2a")).toBeVisible();
  // The product never claims the layout matches an official template.
  await expect(page.getByText("układ roboczy")).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(
    page.getByRole("heading", { name: "Harmonogram zajęć teoretycznych", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Drukuj/ })).toBeHidden();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
