import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The instructor queue had nine columns at 1440 px: "Propozycja" cut to
 * "PROP" and "Sugestia", the reason the queue exists, off screen behind a
 * sideways scroll, with "Obsłuż" saying nothing of what it does.
 */
test("at 1440 px the queue fits, says what to do next beside the name and names the action", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/szkoly/warszawa-autowera/kursanci/oczekujacy");

  const table = page.locator("main table").first();
  await expect(table).toBeVisible();
  // The wrapper names itself a sideways-scrolling region only when it overflows.
  await expect(
    page.getByRole("region", { name: "Tabela przewijana w poziomie" }),
  ).toHaveCount(0);

  const headers = (await table.locator("thead th").allInnerTexts()).map(
    (text) => text.trim().toLowerCase(),
  );
  expect(headers.slice(0, 2)).toEqual(["kursant", "co dalej"]);
  expect(headers).toContain("formalności i płatność");
  await expect(
    table.getByRole("link", { name: "Przypisz instruktora" }).first(),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});
