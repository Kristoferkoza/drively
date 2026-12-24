import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-RUN-01 slice 4/4: the third thing the acceptance run has to pass, and the
// only one nothing covered. Landing and search are in public-smoke, login is in
// logged-in-smoke; buying something was checked by hand or not at all.
//
// It runs against whatever DRIVELY_WEB_URL points at, which is how the same
// spec proves a development build and a production image: the flow is the
// product's, not the stack's.
//
// SCOPE-02 put the price list behind the marketplace flag, so the default pilot
// build answers 404 here and the spec skips. The lane that exercises it is
// `node scripts/claude/web-e2e.mjs --marketplace e2e/<this file>`.
test("demo learner buys theory access and sees the confirmation", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "student");

  const pricing = await page.goto("/platnosci/cennik");
  test.skip(
    (pricing?.status() ?? 404) === 404,
    "marketplace off in this build, run with --marketplace",
  );

  const buyButton = page.getByRole("button", { name: "Kup dostęp do teorii" });
  await expect(buyButton).toBeVisible();

  // Consent is a gate, not decoration: the button stays disabled until it is
  // ticked, and the backend refuses a checkout without it either way.
  await expect(buyButton).toBeDisabled();
  await page.locator("button[role=checkbox]").first().click();
  await expect(buyButton).toBeEnabled();

  await buyButton.click();

  // The demo operator answers immediately, so the redirect lands on our own
  // status page. A real operator would send the browser to its own domain,
  // which is why this waits for the status route rather than for a success
  // message on the page it started from.
  await page.waitForURL(/\/platnosci\/[0-9a-f-]{36}/, { timeout: 20000 });
  await expect(
    page.getByText("Płatność potwierdzona", { exact: true }),
  ).toBeVisible({ timeout: 20000 });

  expectNoPageErrors(telemetry, { allow: ["401"] });
});
