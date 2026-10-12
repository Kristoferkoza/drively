import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const RESUME = /^Wznów egzamin \(pytanie \d+ z \d+, zostało \d\d:\d\d\)$/;

// The counter and every second-level heading, the question's own among them.
const examPosition = async (page: Page) => {
  const counter = page.getByText(/^Pytanie \d+ \/ \d+$/);
  await expect(counter).toBeVisible();
  return {
    counter: (await counter.textContent())?.trim(),
    headings: await page.getByRole("heading", { level: 2 }).allTextContents(),
  };
};

// The student persona has the school's theory access, so a rerun is never stopped
// by the free daily limit; an attempt a previous run left running is resumed instead.
test("the learner leaves a mock exam and resumes it at the same question from the theory dashboard", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "student");

  await page.goto("/teoria");
  const examEntry = page.getByRole("link", { name: /^(Wznów|Rozpocznij) egzamin/ }).first();
  await expect(examEntry).toBeVisible();
  await examEntry.click();
  await page.waitForURL("**/teoria/egzamin-probny**");
  const before = await examPosition(page);
  const questionNumber = before.counter?.match(/^Pytanie (\d+)/)?.[1];

  // Start offers the same way back, ahead of practising.
  await page.goto("/strona-glowna");
  await expect(
    page.getByRole("link", { name: `Wznów egzamin (pytanie ${questionNumber} z 32`, exact: false }),
  ).toBeVisible();

  await page.goto("/teoria");
  const resume = page.getByRole("link", { name: RESUME }).first();
  await expect(resume).toContainText(`Wznów egzamin (pytanie ${questionNumber} z 32`);
  await expect(resume).toHaveAttribute("href", /podejscie=/);

  // The address carries the attempt, so a browser that stored nothing comes back too.
  await page.evaluate(() => window.localStorage.clear());
  await resume.click();
  await page.waitForURL("**/teoria/egzamin-probny**");
  expect(await examPosition(page)).toEqual(before);

  expectNoPageErrors(telemetry);
});
