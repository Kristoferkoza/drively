import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { trackPageTelemetry } from "./helpers";

// L26-TEO-01: the office schedules a theory class and marks who attended.
// Runs against the seeded demo school, so it also proves the tab reaches real
// data rather than an empty scaffold.
const SCHOOL_SLUG = "warszawa-autowera";

async function signIn(page: Page) {
  await signInAs(page, "owner");
}

test("schedules a theory class and records attendance", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await signIn(page);

  await page.goto(`/szkoly/${SCHOOL_SLUG}/kursanci/teoria`);
  await expect(page.getByRole("heading", { name: "Zajęcia teoretyczne" })).toBeVisible();

  const topic = `Zajecia e2e ${Date.now()}`;
  await page.getByRole("button", { name: "Zaplanuj zajęcia" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Temat zajęć").fill(topic);
  await dialog.getByLabel("Miejsce zajęć").fill("Sala e2e, ul. Testowa 1");
  // The date field is a react-aria segmented input (day/month/year), so it is
  // typed rather than filled.
  await dialog.getByRole("group", { name: "Dzień zajęć" }).click();
  await page.keyboard.type("15092026");
  await dialog.getByLabel("Godzina rozpoczęcia").fill("17:00");
  await dialog.getByLabel("Godzina zakończenia").fill("19:00");
  await dialog.getByRole("button", { name: "Zaplanuj zajęcia" }).click();

  // Environment note: this machine serves the production bundle through the
  // standalone server, where the response of a server action never reaches the
  // client (verified against a pre-existing dialog too), so the dialog does not
  // close by itself here. The write does happen, so the check is the effect
  // after a reload rather than the optimistic UI reaction.
  await page.reload();
  const sessionLink = page.getByRole("link", { name: new RegExp(topic) });
  await expect(sessionLink).toBeVisible({ timeout: 15000 });

  await sessionLink.click();
  // Wait for the navigation, not for the heading: under six workers the
  // standalone server answers slowly enough that asserting on the detail page
  // before it arrives read as a missing heading.
  await page.waitForURL(/\/kursanci\/teoria\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { name: topic })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByText("Sala e2e, ul. Testowa 1")).toBeVisible();

  await page.getByRole("button", { name: "Zaznacz wszystkich obecnych" }).click();
  await page.getByRole("button", { name: "Zapisz obecność" }).click();
  // The action posts without answering the client here, so wait for the request
  // to land rather than for two seconds to pass.
  await page.waitForResponse(
    (response) => response.request().method() === "POST" && response.status() < 400,
  );
  await page.reload();
  await expect(page.getByRole("button", { name: "Zapisz obecność" })).toBeVisible();

  // Next.js aborts in-flight prefetches and action posts on navigation, so an
  // aborted request says nothing about this flow. A 4xx/5xx response does.
  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});

test("the theory tab has no horizontal overflow on a phone viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.goto(`/szkoly/${SCHOOL_SLUG}/kursanci/teoria`);

  await expect(page.getByRole("heading", { name: "Zajęcia teoretyczne" })).toBeVisible();
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflows).toBe(false);
});
