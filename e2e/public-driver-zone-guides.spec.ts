import { expect, test } from "@playwright/test";

import { trackPageTelemetry } from "./helpers";

// L26-DZ-04 slice 1/3: the driver zone guides are readable without an account.
// Owner's ruling of 2026-08-01 (decision A3). Every one of these used to sit
// under `(dashboard)`, which redirects a guest to /logowanie, so the content
// meant to bring people in was visible only to people who had already arrived.
//
// The URLs did not change: the route groups are invisible in the address, so a
// page that moved from `(dashboard)` to `(public)` keeps its link.
const GUIDES = [
  { path: "/strefa-kierowcy/formalnosci", heading: "Formalności" },
  { path: "/strefa-kierowcy/egzamin", heading: "Egzamin" },
  { path: "/strefa-kierowcy/po-zdaniu", heading: "Po zdaniu" },
];

for (const guide of GUIDES) {
  test(`a guest reads ${guide.path} in full`, async ({ page }) => {
    const telemetry = trackPageTelemetry(page);

    const response = await page.goto(guide.path);

    expect(response?.status()).toBe(200);
    // Not the login page wearing the right URL.
    expect(page.url()).toContain(guide.path);
    await expect(page.getByRole("heading", { level: 1, name: guide.heading })).toBeVisible();

    // Saving and marking as done belong to somebody with an account. A button
    // whose only possible answer is "sign in first" is a wall with a label.
    await expect(page.getByRole("button", { name: /^Zapisz$|^Zapisano$/ })).toHaveCount(0);

    const realFailures = telemetry.failedRequests.filter(
      (entry) => !entry.includes("ERR_ABORTED"),
    );
    expect(realFailures, realFailures.join("\n")).toEqual([]);
    expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  });
}

// L26-DZ-04 slice 2/3: the legal update archive, listing and article.
test("a guest reads the legal update listing and one article in full", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  const listing = await page.goto("/strefa-kierowcy/aktualnosci");

  expect(listing?.status()).toBe(200);
  expect(page.url()).toContain("/strefa-kierowcy/aktualnosci");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // "Powiadomienia" subscribes an account to a topic, so it has no business
  // on a page nobody is signed in to.
  await expect(page.getByRole("link", { name: "Powiadomienia" })).toHaveCount(0);

  await page.getByRole("link", { name: "Czytaj więcej" }).first().click();
  await page.waitForURL(/\/strefa-kierowcy\/aktualnosci\/[0-9a-f-]+/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Reporting content belongs to somebody who can be written back to.
  await expect(page.getByRole("button", { name: /Zgłoś/ })).toHaveCount(0);

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});

test("the personalised half of the driver zone still asks for a login", async ({ page }) => {
  for (const path of [
    "/strefa-kierowcy/dla-mnie",
    "/strefa-kierowcy/preferencje",
    "/strefa-kierowcy/moje-zgloszenia",
    "/strefa-kierowcy/aktualnosci/powiadomienia",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/logowanie/);
  }
});
