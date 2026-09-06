import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-OPS-03: a waiting student is a case the front desk can close from the
// inbox, in one click, without opening the student's card.
test("the inbox offers a one-click assignment for a waiting student", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  // Paging down to the first-lesson row below is ten server-rendered loads of
  // a list the backend rebuilds on every request; under three workers that
  // can pass the default budget without anything being wrong.
  test.slow();

  await signInAs(page, "owner");

  const inbox = "/szkoly/warszawa-autowera/operacje/skrzynka?rozmiarStrony=30";
  await page.goto(inbox);

  const waitingRow = page
    .getByText("Kursant czeka na instruktora")
    .first()
    .locator("xpath=ancestor::div[contains(@class,'rounded-md')][1]");

  await expect(waitingRow).toBeVisible();

  // Either the student named a preferred instructor (one-click assign) or they
  // did not, and then the row sends the decision to the card instead of
  // guessing who should teach them.
  const assignButton = waitingRow.getByRole("button", { name: /^Przypisz / });
  const pickLink = waitingRow.getByRole("link", {
    name: /Wybierz instruktora|Wybierz innego/,
  });
  await expect(assignButton.or(pickLink).first()).toBeVisible();

  // Slice 2/2: a course whose practice never started sends the office straight
  // into the planning dialog, scheduling is a date and a vehicle, not a click.
  // The seed's paperwork persona is that course: an instructor assigned, one
  // cancelled lesson and nothing scheduled (QA-34). Its due date is the
  // assignment, so it sorts behind the few hundred older overdue rows the
  // background layer's unsigned lessons make; the office pages down to it at
  // the largest page size, and so does this, as far as the footer says.
  const firstLessonRow = page
    .getByText("Kurs bez pierwszej jazdy")
    .first()
    .locator("xpath=ancestor::div[contains(@class,'rounded-md')][1]");
  const footer = await page
    .getByText(/Strona [0-9]+ z [0-9]+/)
    .first()
    .textContent();
  const pageCount = Number(footer?.match(/Strona [0-9]+ z ([0-9]+)/)?.[1]);
  expect(
    pageCount,
    "the inbox footer does not name the page count as 'Strona X z Y'",
  ).toBeGreaterThan(0);
  // A short wait per page rather than an instant `isVisible`: the list is
  // server-rendered, so a page that has the row shows it at load, and a page
  // that does not should not be skipped past because of render timing.
  const rowOnThisPage = () =>
    firstLessonRow.waitFor({ state: "visible", timeout: 500 }).then(
      () => true,
      () => false,
    );
  for (let pageNumber = 2; pageNumber <= pageCount; pageNumber += 1) {
    if (await rowOnThisPage()) break;
    await page.goto(`${inbox}&strona=${pageNumber}`);
  }
  await expect(firstLessonRow).toBeVisible();
  await expect(
    firstLessonRow.getByRole("link", { name: "Zaplanuj pierwszą jazdę" }),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});
