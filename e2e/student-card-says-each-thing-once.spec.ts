import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  demoPaperwork,
  demoStudent,
  expectNoPageErrors,
  trackPageTelemetry,
} from "./helpers";

/*
 * The learner's card said the start and the next lesson twice, buried a waiting
 * proposal under three "assigned" signals, showed a queue estimate for a
 * learner who already has an instructor, and offered an instructor the button
 * to call themselves.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

const cardOf = async (page: Page, email: string) => {
  await page.goto(`${SCHOOL}/kursanci?szukaj=${encodeURIComponent(email)}`);
  const href = await page
    .locator('a[href*="/kursanci/"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .find((value) => /\/kursanci\/[0-9a-f-]{36}$/.test(value)),
    );
  expect(href, `a demo course for ${email}`).toBeTruthy();
  return href!;
};

test("the overview says the start once and a waiting proposal comes first on its tab", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  const card = await cardOf(page, demoPaperwork.email);

  await page.goto(`${card}/podsumowanie`);
  await expect(page.getByText("Start kursu", { exact: true })).toHaveCount(1);
  await expect(
    page.getByText("Najbliższa lekcja", { exact: true }),
  ).toHaveCount(1);

  // The seed gives this learner a proposal waiting on the office.
  await page.getByRole("link", { name: "Sprawdź propozycję" }).first().click();
  await expect(page).toHaveURL(/\/instruktor#propozycja-instruktora$/);
  await expect(page.locator("#propozycja-instruktora")).toBeInViewport();
  // Assigned to someone already, so there is no queue to estimate.
  await expect(page.getByText("Szacowanie kolejki")).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

test("an instructor on their own learner's card has no estimate and no call to themselves", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");
  await page.setViewportSize({ width: 390, height: 844 });
  const card = await cardOf(page, demoStudent.email);

  await page.goto(`${card}/instruktor`);
  await expect(page.getByRole("heading", { name: "Instruktor" })).toBeVisible();
  await expect(page.getByText("Szacowanie kolejki")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Zadzwoń do instruktora" }),
  ).toHaveCount(0);

  expectNoPageErrors(telemetry);
});
