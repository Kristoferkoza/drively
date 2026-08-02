import { expect, test } from "@playwright/test";

import { demoStudent, trackPageTelemetry } from "./helpers";

// L26-FUNNEL-02: the first three funnel steps are produced by anonymous
// traffic, from the public tree, without anybody signing in. Until this row
// every step lived under `(dashboard)`, behind the login redirect, so the
// funnel described people who already had an account.
//
// The beacons are asserted on the wire rather than through the school's report:
// what the row is about is the browser sending the step at all, and the report
// carries seeded rows that would make a non-zero count prove nothing.
test("the public city, profile and offer pages each send their funnel step", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  const beacons: { eventType: string; schoolUuid?: string; schoolUuids?: string[] }[] = [];

  page.on("request", (request) => {
    if (!request.url().includes("/api/funnel")) return;
    const body = request.postData();
    if (body) beacons.push(JSON.parse(body));
  });

  await page.goto("/szkoly-jazdy/warszawa");
  await expect(page.getByRole("link", { name: /AUTOWERA/ }).first()).toBeVisible();
  await expect
    .poll(() => beacons.filter((b) => b.eventType === "SCHOOL_LISTED").length)
    .toBeGreaterThan(0);
  const listed = beacons.find((b) => b.eventType === "SCHOOL_LISTED");
  // One request for the whole page of schools, not one per card.
  expect(listed?.schoolUuids?.length).toBeGreaterThan(0);

  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");
  await expect
    .poll(() => beacons.find((b) => b.eventType === "SCHOOL_OPENED")?.schoolUuid)
    .toBeTruthy();

  await page.getByRole("link", { name: /Zobacz kurs|Szczegóły|Zapisz/ }).first().click();
  await page.waitForURL(/\/kursy\//);
  // The step that was broken: it used to travel without a school, so the row
  // landed with no subject and no school could see it in its own funnel.
  await expect
    .poll(() => beacons.find((b) => b.eventType === "OFFER_OPENED")?.schoolUuid)
    .toBeTruthy();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});

// The same step on the signed-in tree, which is where it was broken: the row
// sent `OFFER_OPENED` with a category and no school, so every one of those rows
// landed with `school=None`.
test("selecting an offer while signed in names the school", async ({ page }) => {
  const beacons: { eventType: string; schoolUuid?: string }[] = [];

  page.on("request", (request) => {
    if (!request.url().includes("/api/funnel")) return;
    const body = request.postData();
    if (body) beacons.push(JSON.parse(body));
  });

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoStudent.email);
  await page.locator("input[type=password]").fill(demoStudent.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/wyszukiwarka/szkoly?kategoria=B");
  await page.getByRole("link", { name: /AUTOWERA/ }).first().click();
  await page.waitForURL(/\/wyszukiwarka\/szkoly\/[0-9a-f-]+/);

  // The offer row itself, not the category filter chip next to it.
  await page.getByRole("button", { name: /^Kurs kategorii/ }).first().click();

  await expect
    .poll(() => beacons.find((b) => b.eventType === "OFFER_OPENED")?.schoolUuid)
    .toBeTruthy();
});
