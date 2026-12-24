import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The generator put its result under the diagnostics of every day, scrolled out of
 * sight on a phone, and an empty preview read as a red error. Previewed only, never
 * saved, so the demo calendar stays as it was.
 */
for (const width of [1440, 390]) {
  test(`at ${width}px the slot generator shows its result first and an empty one calmly`, async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAs(page, "instructor");
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/szkoly/warszawa-autowera/lekcje/kalendarz");

    await page.getByRole("button", { name: "Wygeneruj wolne terminy" }).click();
    const dialog = page.getByRole("dialog", {
      name: "Wygeneruj wolne terminy",
    });
    await dialog.getByRole("button", { name: "Wygeneruj podgląd" }).click();

    const result = dialog.getByRole("heading", { name: "Proponowane terminy" });
    await expect(result).toBeInViewport();
    await expect(
      dialog.getByText("Popraw propozycje przed zapisem"),
    ).toHaveCount(0);

    // The result and its save button come before the diagnostics of the days,
    // which open only on request.
    const save = dialog.getByRole("button", {
      name: "Zapisz wygenerowane terminy",
    });
    const diagnostics = dialog.getByRole("heading", {
      name: "Szczegóły dni",
    });
    const saveBox = await save.boundingBox();
    const diagnosticsBox = await diagnostics.boundingBox();
    expect(saveBox && diagnosticsBox && saveBox.y < diagnosticsBox.y).toBe(
      true,
    );
    const days = diagnostics
      .locator("xpath=ancestor::div[.//button[@aria-expanded]][1]")
      .locator("button[aria-expanded]");
    for (const day of await days.all()) {
      await expect(day).toHaveAttribute("aria-expanded", "false");
    }

    expectNoPageErrors(telemetry);
  });
}
