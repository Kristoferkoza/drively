import { expect, test } from "@playwright/test";

import {
  demoStudent,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

/*
 * A learner whose week had no free slot saw an empty grid and paged forward
 * week by week. A week that is over never has one, so the notice shows there
 * and leads to the day of the next free slot.
 */
test("an empty learner calendar week leads to the next free slot", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInWithCredentials(page, demoStudent);
  await page.goto("/moje-kursy");

  const courses = await page
    .locator('a[href^="/moje-kursy/"]')
    .evaluateAll((links) => [
      ...new Set(
        links
          .map((link) => link.getAttribute("href") ?? "")
          .filter((href) => /^\/moje-kursy\/[0-9a-f-]{36}$/.test(href)),
      ),
    ]);

  const pastDay = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const notice = page.getByText("W tym tygodniu nie ma wolnych terminów");
  const jump = page.getByRole("button", { name: "Najbliższy wolny termin" });
  let found = false;
  for (const course of courses) {
    await page.goto(`${course}/jazdy?dzien=${pastDay}`);
    // Whichever the course answers with; an inactive one cannot be booked at all.
    await expect(
      jump.or(page.getByText("Rezerwacja niedostępna")).first(),
    ).toBeVisible();
    if (await jump.isVisible()) {
      found = true;
      break;
    }
  }
  expect(
    found,
    "seed demo nie daje kursantowi student wolnego terminu w ciągu miesiąca; uruchom seed_demo_data",
  ).toBe(true);

  await jump.click();
  await expect(page).not.toHaveURL(new RegExp(`dzien=${pastDay}`));
  await expect(notice).toBeHidden();
  await expect(
    page.getByRole("button", { name: /Wolny termin/ }).first(),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});
