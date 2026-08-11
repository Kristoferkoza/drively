import { expect, test } from "@playwright/test";

import { trackPageTelemetry } from "./helpers";

// Launch blockers 3 and 4. The consent at checkout named a regulamin nobody
// could open from the screen where money leaves the account, and the pricing
// page sold a renewal without a word about the period already running.
//
// The demo learner with a manually granted seven-day theory access is the only
// account that can show the second half, so this one signs in inline rather than
// reusing a stored session.
const learnerWithAccess = {
  email: "candidate@drively.com",
  password: "StrongPass123!",
};

test("the pricing page opens what it asks you to accept, and says what a purchase does", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(learnerWithAccess.email);
  await page.locator("input[type=password]").fill(learnerWithAccess.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), {
    timeout: 30000,
  });

  await page.goto("/platnosci/cennik");

  // Blocker 4: the badge carries the date and the page says the next purchase
  // adds to it, which is what the backend now actually does.
  await expect(page.getByText(/Masz dostęp do \d{2}\.\d{2}\.\d{4}/)).toBeVisible();
  await expect(page.getByText(/Kolejny zakup/)).toBeVisible();
  await expect(page.getByText(/Nie tracisz opłaconych dni/)).toBeVisible();

  // Blocker 3: the consent names two documents and both open.
  const termsLink = page
    .getByRole("link", { name: "regulamin", exact: true })
    .first();
  await expect(termsLink).toBeVisible();
  await expect(termsLink).toHaveAttribute("href", "/regulamin");

  const paymentRulesLink = page
    .getByRole("link", { name: /zasady płatności i zwrotów/ })
    .first();
  await expect(paymentRulesLink).toBeVisible();
  await expect(paymentRulesLink).toHaveAttribute("href", "/polityka-zwrotow");

  // The document really is served, not just linked: the defect this replaces was
  // a consent pointing at a route nobody had written.
  const response = await page.request.get("/regulamin");
  expect(response.status()).toBe(200);

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
