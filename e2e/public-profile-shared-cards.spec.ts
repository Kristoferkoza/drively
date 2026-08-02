import { expect, test } from "@playwright/test";

import { trackPageTelemetry } from "./helpers";

// L26-MKT-03: the public profile renders the same location card and the same
// review rows as the signed-in one, instead of a drifted copy of both.
//
// L26-MKT-05 took the phone number and the e-mail out of that card on both
// routes, so what used to prove the merge landed (a tel: link the public copy
// lacked) now proves the opposite thing: no direct channel is published, and
// the inquiry form is the way to reach the school before a purchase.
test("the public school profile uses the shared location card and review rows", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");

  await expect(page.getByRole("heading", { name: "Adres i godziny" })).toBeVisible();
  // The address line, kept by the merged card.
  await expect(page.getByText("Warszawa", { exact: false }).first()).toBeVisible();
  // Nothing anywhere on the page dials or writes to the school directly. The
  // site footer keeps its own `mailto:` to Drively, which is the platform
  // answering for itself and the opposite of what MKT-05 is about, so the
  // assertion names the school's channels rather than counting links.
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  const mailtoTargets = await page
    .locator('a[href^="mailto:"]')
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    );
  expect(
    mailtoTargets.filter((href) => !href.endsWith("@drively.pl")),
    mailtoTargets.join("\n"),
  ).toEqual([]);
  // The path that replaced them.
  await expect(page.getByRole("heading", { name: "Zapytaj o kurs" })).toBeVisible();

  await expect(
    page.getByRole("heading", { name: "Opinie kursantów" }),
  ).toBeVisible();
  // The shared review row writes the category as "Kat. B - ...", where the
  // public copy wrote "kat. B".
  await expect(page.getByText(/^Kat\. /).first()).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
