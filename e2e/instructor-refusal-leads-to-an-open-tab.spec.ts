import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const SCHOOL = "/szkoly/warszawa-autowera";

// Every operations refusal an instructor meets has the same shape and the same
// way on: their own lessons to confirm, not the school centre.
test("an instructor's operations refusals lead to their lessons to confirm", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");

  const onward = page.getByRole("link", {
    name: "Przejdź do zakładki „Moje jazdy do potwierdzenia”",
  });

  for (const [tab, title] of [
    ["skrzynka", "Skrzynka spraw jest poza Twoim zakresem"],
    ["pierwsza-jazda", "Planowanie pierwszej jazdy jest poza Twoim zakresem"],
  ]) {
    await page.goto(`${SCHOOL}/operacje/${tab}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(onward).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Wróć do centrum szkoły" }),
    ).toHaveCount(1);
  }

  await onward.click();
  await page.waitForURL(`**${SCHOOL}/operacje/rozliczenia`);

  expectNoPageErrors(telemetry);
});

test("the school calendar refusal leads an instructor to the lesson calendar", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");

  await page.goto(`${SCHOOL}/szkola/kalendarz`);

  await expect(
    page.getByRole("heading", {
      name: "Kalendarz szkoły jest poza Twoim zakresem",
    }),
  ).toBeVisible();
  // The owner finds the switch under this name on the access card.
  await expect(page.getByText("„Dostępność kadry”")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Przejdź do zakładki „Kalendarz”" }),
  ).toHaveAttribute("href", `${SCHOOL}/lekcje/kalendarz`);

  expectNoPageErrors(telemetry);
});
