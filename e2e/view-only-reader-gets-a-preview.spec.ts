import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { entityLinks, expectNoPageErrors, trackPageTelemetry } from "./helpers";

// A reader without the editing right keeps the disabled fields under one
// "view only" sentence, and a number they may not see is left out, not refused.
const SCHOOL = "/szkoly/warszawa-autowera";

async function firstCoursePath(page: Page) {
  await page.goto(`${SCHOOL}/kursanci`);
  const [coursePath] = await entityLinks(page, "kursanci");
  expect(coursePath, "a course in the demo roster").toBeTruthy();
  return coursePath!;
}

test("the instructor sees the school photos as a preview", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");
  await page.goto(`${SCHOOL}/szkola/zdjecia`);

  await expect(
    page.getByText(/Masz dostęp tylko do podglądu ustawień/),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Podgląd w aplikacji" }),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});

for (const tab of ["cennik", "uslugi"]) {
  test(`the office reads finanse/${tab} as a preview`, async ({ page }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAs(page, "office");
    await page.goto(`${SCHOOL}/finanse/${tab}`);

    await expect(
      page.getByText(/Masz dostęp tylko do podglądu cennika/),
    ).toBeVisible();

    expectNoPageErrors(telemetry);
  });
}

test("the instructor's finances tile leaves the revenue out", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");
  await page.goto(SCHOOL);

  const finances = page.getByRole("link", { name: /Finanse/ });
  await expect(finances).toBeVisible();
  await expect(finances).toContainText("Oferty");
  await expect(finances).not.toContainText("Wpływy w tym miesiącu");
  await expect(page.getByText("Brak dostępu")).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

test("the course card shows its value only to whoever may read money", async ({
  page,
}) => {
  // A course the instructor can open; the owner reaches every course.
  await signInAs(page, "instructor");
  const coursePath = await firstCoursePath(page);
  await page.goto(coursePath);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Wartość kursu")).toHaveCount(0);

  await signInAs(page, "owner");
  await page.goto(coursePath);
  await expect(page.getByText("Wartość kursu")).toBeVisible();
});
