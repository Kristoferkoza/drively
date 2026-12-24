import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-KOM-02: e-mail has a delivery path; SMS and push do not. A switch that
// promises a channel nobody drains is worse than no switch.
test("the preferences screen only offers channels the product delivers on", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/profil/preferencje");

  await expect(page.getByText("E-mail").first()).toBeVisible();
  await expect(page.getByText("Powiadomienia push")).toHaveCount(0);
  await expect(page.getByText("Ważne powiadomienia przez SMS")).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

// QA-MAIL-003: the same rule applies to a notification type nothing produces.
// "Aktualizacje postępów" had no consumer at all, unlike "Przypomnienia o
// egzaminach", which gained one instead of losing the switch.
test("the preferences screen only offers notification types the product acts on", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/profil/preferencje");

  await expect(page.getByText("Przypomnienia o egzaminach")).toBeVisible();
  await expect(page.getByText("Aktualizacje postępów")).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

// The only channel says what switching it off means, so nobody reads it as muting the inbox.
test("the e-mail switch says what turning it off leaves", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/profil/preferencje");

  await expect(
    page.getByRole("switch", { name: "E-mail", exact: true }),
  ).toHaveAccessibleDescription(
    "Przypomnienia o lekcjach i prośba o ocenę kursu przychodzą też na pocztę. Po wyłączeniu zostają tylko w Powiadomieniach.",
  );

  expectNoPageErrors(telemetry);
});
