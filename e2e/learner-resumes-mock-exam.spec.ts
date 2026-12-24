import { expect, request, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  PANEL_MUTATION_TIMEOUT,
  demoStudent,
  expectNoPageErrors,
  trackPageTelemetry,
} from "./helpers";

const BACKEND = process.env.DRIVELY_E2E_BACKEND_URL ?? "http://127.0.0.1:8000";
const RESUME = /^Wznów egzamin \(pytanie \d+ z \d+, zostało \d\d:\d\d\)$/;
// Coming back is two page loads, each up to about 9 s on the shared stack (see
// PANEL_MUTATION_TIMEOUT), with room to spare.
const ROUND_TRIP_SECONDS = 25;

// The counter and every second-level heading, the question's own among them.
// Opening the exam creates or resumes the attempt, a shared-backend round trip.
const examPosition = async (page: Page) => {
  const counter = page.getByText(/^Pytanie \d+ \/ \d+$/);
  await expect(counter).toBeVisible({ timeout: PANEL_MUTATION_TIMEOUT });
  return {
    counter: (await counter.textContent())?.trim(),
    headings: await page.getByRole("heading", { level: 2 }).allTextContents(),
  };
};

const openExam = async (page: Page) => {
  await page.goto("/teoria");
  const examEntry = page
    .getByRole("link", { name: /^(Wznów|Rozpocznij) egzamin/ })
    .first();
  await expect(examEntry).toBeVisible();
  await examEntry.click();
  await page.waitForURL("**/teoria/egzamin-probny**");
  return examPosition(page);
};

// The server runs each question's clock, and reading the attempt moves it on past
// a question whose time is up. No attempt left means the next opening starts one.
const secondsLeftOnQuestion = async () => {
  const api = await request.newContext({ baseURL: BACKEND });
  const token = await api.post("/api/v1/auth/token/", { data: demoStudent });
  const headers = { Authorization: `Bearer ${(await token.json()).access}` };
  const summary = await (
    await api.get("/api/v1/theory/summary/", { headers })
  ).json();
  const sessionId = summary.inProgressExam?.sessionId;
  const session = sessionId
    ? await (
        await api.get(`/api/v1/theory/exam-sessions/${sessionId}/`, { headers })
      ).json()
    : null;
  await api.dispose();
  if (!session?.currentQuestion) return Infinity;
  const left =
    (Date.parse(session.currentQuestion.deadlineAt) -
      Date.parse(session.serverNow)) /
    1000;
  expect(
    left,
    "the session payload names deadlineAt and serverNow",
  ).not.toBeNaN();
  return left;
};

// The student persona has the school's theory access, so a rerun is never stopped
// by the free daily limit; an attempt a previous run left running is resumed instead.
test("the learner leaves a mock exam and resumes it at the same question from the theory dashboard", async ({
  page,
}) => {
  // Up to one question's 50 s is waited out below, on top of the page loads.
  test.slow();
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "student");

  // Left on the exam page, a question running out answers itself and races the
  // reads below, so the learner steps out to Start first.
  let before = await openExam(page);
  await page.goto("/strona-glowna");
  // A question has 35 or 50 s, so one close to its end would move on while the
  // learner is away; the next one starts with its whole time.
  if ((await secondsLeftOnQuestion()) < ROUND_TRIP_SECONDS) {
    await expect
      .poll(secondsLeftOnQuestion, { timeout: 60_000, intervals: [1000] })
      .toBeGreaterThanOrEqual(ROUND_TRIP_SECONDS);
    // An attempt that ran out meanwhile would reopen from storage on its result.
    await page.evaluate(() => window.localStorage.clear());
    before = await openExam(page);
    await page.goto("/strona-glowna");
  }
  const questionNumber = before.counter?.match(/^Pytanie (\d+)/)?.[1];

  // Start offers the same way back, ahead of practising.
  await expect(
    page.getByRole("link", {
      name: `Wznów egzamin (pytanie ${questionNumber} z 32`,
      exact: false,
    }),
  ).toBeVisible();

  await page.goto("/teoria");
  const resume = page.getByRole("link", { name: RESUME }).first();
  await expect(resume).toContainText(
    `Wznów egzamin (pytanie ${questionNumber} z 32`,
  );
  await expect(resume).toHaveAttribute("href", /podejscie=/);

  // The address carries the attempt, so a browser that stored nothing comes back too.
  await page.evaluate(() => window.localStorage.clear());
  await resume.click();
  await page.waitForURL("**/teoria/egzamin-probny**");
  expect(await examPosition(page)).toEqual(before);

  expectNoPageErrors(telemetry);
});
