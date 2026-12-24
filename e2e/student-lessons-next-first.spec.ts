import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { demoStudent, expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The card's lessons ran newest first, so the next lesson named in the header
 * sat third, and an instructor's own lessons looked like everybody else's.
 */
const SCHOOL = "/szkoly/warszawa-autowera";
const LESSON_TIME =
  /^(\d{2})\.(\d{2})\.(\d{4}) · (\d{2}):(\d{2})-(\d{2}):(\d{2})/;

// Wall-clock minutes in the school's zone, so a label and "now" compare directly.
const wallClock = (label: string) => {
  const [, day, month, year, hour, minute, endHour, endMinute] =
    label.match(LESSON_TIME)!;
  return {
    start: Date.UTC(+year, +month - 1, +day, +hour, +minute),
    end: Date.UTC(+year, +month - 1, +day, +endHour, +endMinute),
  };
};
const warsawNow = () =>
  Date.parse(
    `${new Date().toLocaleString("sv-SE", { timeZone: "Europe/Warsaw" }).replace(" ", "T")}Z`,
  );

test("the lessons tab starts with the next lesson and marks the instructor's own", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto(
    `${SCHOOL}/kursanci?szukaj=${encodeURIComponent(demoStudent.email)}`,
  );
  const card = await page
    .locator('a[href*="/kursanci/"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .find((href) => /\/kursanci\/[0-9a-f-]{36}$/.test(href)),
    );
  expect(card, "the instructor's demo learner").toBeTruthy();
  await page.goto(`${card}/lekcje`);

  await expect(
    page.getByRole("heading", { name: "Jazdy kursanta" }),
  ).toBeVisible();
  const labels = (await page.locator("div:has(> time)").allTextContents())
    .map((text) => text.replace(/\s+/g, " ").trim())
    .filter((text) => LESSON_TIME.test(text));
  expect(labels.length).toBeGreaterThan(1);

  // Lessons still ahead first, nearest first; then the ones gone by, newest first.
  const now = warsawNow();
  const lessons = labels.map(wallClock);
  const ahead = lessons
    .filter((lesson) => lesson.end > now)
    .map((lesson) => lesson.start);
  const gone = lessons
    .filter((lesson) => lesson.end <= now)
    .map((lesson) => lesson.start);
  expect(
    ahead.length,
    "the seed gives this learner a lesson ahead",
  ).toBeGreaterThan(0);
  expect(lessons.map((lesson) => lesson.start)).toEqual([
    ...[...ahead].sort((a, b) => a - b),
    ...[...gone].sort((a, b) => b - a),
  ]);

  await expect(
    page.getByText("Twoja jazda", { exact: true }).first(),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});
