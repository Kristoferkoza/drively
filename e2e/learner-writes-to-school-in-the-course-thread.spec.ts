import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// The demo learner's course is running, so its thread takes messages and both
// contact buttons open it rather than the mail client.
test("contacting the school from the course list and the course page opens the course thread", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "student");

  await page.goto("/moje-kursy");
  const contact = page.getByRole("link", { name: "Skontaktuj się" }).first();
  await expect(contact).toHaveAttribute(
    "href",
    /\/moje-kursy\/[0-9a-f-]{36}\/wiadomosci$/,
  );

  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL(/\/moje-kursy\/[0-9a-f-]{36}/);
  // The school card and the payment card both offer it; neither may be e-mail.
  const write = page.getByRole("link", { name: "Napisz do szkoły" });
  await expect(write.first()).toBeVisible();
  for (const href of await write.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  )) {
    expect(href).toMatch(/\/wiadomosci(\?|$)/);
  }
  await expect(page.getByRole("link", { name: "Napisz e-mail" })).toHaveCount(
    0,
  );

  await write.first().click();
  await page.waitForURL(/\/wiadomosci$/);

  expectNoPageErrors(telemetry);
});
