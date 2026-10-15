import { expect, test, type Locator } from "@playwright/test";

import {
  PANEL_MUTATION_TIMEOUT,
  demoTheoryHeavy,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

// At 390 px the mock exam opened on two large clocks and five notes about the
// reading phase, and category practice on a list of topics nobody could tap,
// with the question and its answers below the first screen.
// Not the student: another spec revokes its theory grant mid-run, and the free
// daily limit then refuses a new exam attempt.
test.use({ viewport: { width: 390, height: 844 } });

const edges = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("element is not on the page");
  return { top: box.y, bottom: box.y + box.height };
};

test("category practice opens on the question at 390 px", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await signInWithCredentials(page, demoTheoryHeavy);
  await page.goto("/teoria/kategorie/znaki-i-sygnaly-drogowe");

  const submit = page.getByRole("button", { name: "Sprawdź odpowiedź" });
  await expect(submit).toBeVisible();
  await expect(page.getByText("Tematy w kategorii")).toHaveCount(0);
  const nav = page.getByRole("navigation", { name: "Nawigacja główna" });
  expect((await edges(submit)).bottom).toBeLessThanOrEqual(
    (await edges(nav)).top,
  );

  expectNoPageErrors(telemetry);
});

test("the mock exam opens on the question with one phase clock at 390 px", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInWithCredentials(page, demoTheoryHeavy);
  await page.goto("/teoria/egzamin-probny");
  // Opening the page creates the attempt, the same shared-backend round trip.
  await expect(page.getByText(/^Pytanie 1 \/ \d+$/)).toBeVisible({
    timeout: PANEL_MUTATION_TIMEOUT,
  });

  // Whatever the phase: one clock for the exam, one for the phase, one sentence.
  await expect(page.getByText(/^\d\d:\d\d$/)).toHaveCount(2);
  await expect(
    page.getByText(
      /^(Odpowiedzi odblokują się po odliczeniu|Możesz już zaznaczyć odpowiedź|Odpowiedź zostanie pominięta)\.$/,
    ),
  ).toHaveCount(1);

  const question = page.getByRole("heading", { level: 2 });
  await expect(question).toHaveCount(1);
  const answers = page.getByRole("radiogroup");
  const buttons = page
    .getByRole("button", { name: "Wyczyść wybór" })
    .locator("xpath=ancestor::div[contains(@class, 'sticky')][1]");
  const lineHeight = await question.evaluate((node) =>
    parseFloat(getComputedStyle(node).lineHeight),
  );
  // Where the bar sticks once the page scrolls; a short question leaves it
  // higher, in the flow, which would make the room depend on the question.
  const barTop = await buttons.evaluate(
    (node) =>
      window.innerHeight -
      parseFloat(getComputedStyle(node).bottom) -
      node.getBoundingClientRect().height,
  );
  const text = await edges(question);
  const answerEdges = await edges(answers);
  const room = barTop - text.top - (answerEdges.bottom - text.bottom);
  // Questions differ in length, so the check is that four lines of one and
  // its answers fit above the sticky buttons.
  expect(room).toBeGreaterThanOrEqual(4 * lineHeight);

  expectNoPageErrors(telemetry);
});
