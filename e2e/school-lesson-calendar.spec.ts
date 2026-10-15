import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";
import { hasHorizontalOverflow, trackPageTelemetry } from "./helpers";

// Browser QA for the lesson calendar reshaped onto the accepted mockup
// (docs/design/02-kalendarz.html, task L26-AUD-02): legend row above the grid,
// day/week switch driven by the URL, and the day view as a hard floor below md.

const CALENDAR_PATH = "/szkoly/warszawa-autowera/lekcje/kalendarz";

async function signInAsOwner(page: import("@playwright/test").Page) {
  await signInAs(page, "owner");
}

// Walks the learner's course calendars a day at a time from today until `accept`
// says the day has what the test needs; a closed course has no calendar and is skipped.
async function walkLearnerCalendar(
  page: import("@playwright/test").Page,
  accept: () => Promise<boolean>,
): Promise<boolean> {
  await page.goto("/moje-kursy");
  const courses = await page
    .locator('a[href^="/moje-kursy/"]')
    .evaluateAll((links) => [
      ...new Set(
        links
          .map(
            (link) =>
              /^\/moje-kursy\/[0-9a-f-]{36}/.exec(
                link.getAttribute("href") ?? "",
              )?.[0],
          )
          .filter((href): href is string => Boolean(href)),
      ),
    ]);
  expect(
    courses.length,
    "seed demo nie ma żadnego kursu kursanta",
  ).toBeGreaterThan(0);

  const timeline = page.getByRole("region", {
    name: "Dzienna oś czasu kalendarza",
  });
  for (const course of courses) {
    for (let offset = 0; offset < 21; offset += 1) {
      const day = new Date();
      day.setDate(day.getDate() + offset);
      const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
      await page.goto(`${course}/jazdy?dzien=${iso}`);
      const hasCalendar = await timeline.waitFor({ timeout: 5_000 }).then(
        () => true,
        () => false,
      );
      if (!hasCalendar) break;
      await page.waitForLoadState("networkidle");
      if (await accept()) return true;
    }
  }
  return false;
}

test.describe("kalendarz jazd", () => {
  test("legend sits above the grid and the view switch changes the time axis", async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAsOwner(page);
    await page.goto(CALENDAR_PATH);

    const legend = page.getByRole("group", { name: "Legenda kalendarza" });
    const weekGrid = page.getByRole("region", {
      name: "Tygodniowa oś czasu kalendarza",
    });
    await expect(legend).toBeVisible();
    await expect(weekGrid).toBeVisible();

    // The key belongs above the thing it decodes.
    const legendBox = await legend.boundingBox();
    const gridBox = await weekGrid.boundingBox();
    expect(legendBox && gridBox && legendBox.y < gridBox.y).toBe(true);

    // Pattern key: a read-only entry, not a filter chip.
    await expect(legend.getByText("Propozycja", { exact: true })).toBeVisible();
    await expect(
      legend.getByText("Nieobecność", { exact: true }),
    ).toBeVisible();

    const viewSwitch = page.getByRole("group", { name: "Widok kalendarza" });
    await expect(viewSwitch).toBeVisible();
    await expect(
      viewSwitch.getByRole("button", { name: "Tydzień" }),
    ).toHaveAttribute("aria-pressed", "true");

    await viewSwitch
      .getByRole("button", { name: "Dzień", exact: true })
      .click();
    await expect(page).toHaveURL(/widok=dzien/);
    await expect(
      page.getByRole("region", { name: "Dzienna oś czasu kalendarza" }),
    ).toBeVisible();
    await expect(weekGrid).toBeHidden();

    await viewSwitch.getByRole("button", { name: "Tydzień" }).click();
    await expect(weekGrid).toBeVisible();

    expect(await hasHorizontalOverflow(page)).toBe(false);
    const errors = telemetry.consoleErrors.filter(
      (entry) => !entry.includes("401"),
    );
    expect(errors, `Błędy konsoli:\n${errors.join("\n")}`).toEqual([]);
  });

  test("hiding a type in the day view leaves the grid where it was", async ({
    page,
  }) => {
    await signInAsOwner(page);
    await page.goto(`${CALENDAR_PATH}?widok=dzien`);

    const dayGrid = page.getByRole("region", {
      name: "Dzienna oś czasu kalendarza",
    });
    const before = await dayGrid.boundingBox();
    await page
      .getByRole("group", { name: "Legenda kalendarza" })
      .locator("button[aria-pressed]")
      .first()
      .click();

    await expect(
      page.getByRole("button", { name: "Pokaż wszystko" }),
    ).toBeVisible();
    expect((await dayGrid.boundingBox())!.y).toBe(before!.y);
  });

  test("the school calendar has one kind of entry, so it shows no legend", async ({
    page,
  }) => {
    await signInAsOwner(page);
    await page.goto("/szkoly/warszawa-autowera/szkola/kalendarz?widok=dzien");

    await expect(
      page.getByRole("region", { name: "Dzienna oś czasu kalendarza" }),
    ).toBeVisible();
    await expect(
      page.getByRole("group", { name: "Legenda kalendarza" }),
    ).toHaveCount(0);
  });

  test("below md the calendar stays in the day view and offers no week", async ({
    page,
  }) => {
    await signInAsOwner(page);
    await page.setViewportSize({ width: 390, height: 780 });
    // Even an explicit week URL must not produce seven columns on a phone.
    await page.goto(`${CALENDAR_PATH}?widok=tydzien`);

    await expect(
      page.getByRole("region", { name: "Dzienna oś czasu kalendarza" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Tygodniowa oś czasu kalendarza" }),
    ).toBeHidden();
    await expect(
      page.getByRole("group", { name: "Widok kalendarza" }),
    ).toBeHidden();
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });

  test("on a phone one tap opens a free slot, and the shortcuts wait for the keyboard", async ({
    page,
  }) => {
    await signInAs(page, "student");
    await page.setViewportSize({ width: 390, height: 780 });

    // The demo puts the learner's free slot about a week ahead.
    const timeline = page.getByRole("region", {
      name: "Dzienna oś czasu kalendarza",
    });
    const slot = page.getByRole("button", { name: /Wolny termin/ }).first();
    expect(
      await walkLearnerCalendar(page, async () => (await slot.count()) > 0),
      "seed demo nie ma wolnego terminu kursanta w trzech tygodniach",
    ).toBe(true);

    const shortcuts = page.getByText("Skróty kalendarza:");
    await slot.click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await expect(shortcuts).toBeHidden();

    // Time, day and instructor once each, the day as dd.mm.rrrr, and the action on screen.
    await expect(sheet.getByText(/^\d{2}\.\d{2}\.\d{4}$/)).toBeVisible();
    await expect(sheet.getByText(/^\d{2}:\d{2}-\d{2}:\d{2}$/)).toHaveCount(1);
    await expect(sheet.getByText("Instruktor", { exact: true })).toHaveCount(1);
    await expect(
      sheet.getByRole("button", { name: "Zarezerwuj ten termin" }),
    ).toBeInViewport();

    await page.reload();
    await timeline.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(shortcuts).toBeVisible();
  });

  test("rescheduling a lesson closes its sheet and shows the reschedule bar", async ({
    page,
  }) => {
    await signInAs(page, "student");
    await page.setViewportSize({ width: 390, height: 780 });

    const lesson = page.getByRole("button", { name: /, Jazda, / });
    const reschedule = page.getByRole("button", { name: "Przełóż termin" });
    // Only a scheduled lesson far enough ahead offers rescheduling, so open each until one does.
    const found = await walkLearnerCalendar(page, async () => {
      for (const candidate of await lesson.all()) {
        await candidate.click();
        if (await reschedule.isVisible({ timeout: 2_000 }).catch(() => false))
          return true;
        await page.keyboard.press("Escape");
      }
      return false;
    });
    expect(found, "seed demo nie ma jazdy kursanta do przełożenia").toBe(true);

    await reschedule.click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByText(/Przekładasz jazdę z/)).toBeVisible();
  });
});

// AUD-71: a confirmed lesson whose time passed read as a future one in the school
// calendar, and its sheet offered no way to close it. Never confirms, so the seed stays.
test("a past confirmed lesson reads Czeka na wpis and its sheet offers to close it", async ({
  page,
}) => {
  await signInAs(page, "instructor");
  await page.setViewportSize({ width: 1440, height: 900 });

  // A card is named by time, kind and learner, so each lesson is opened until one waits for its entry.
  const lessons = page.getByRole("button", {
    name: /^Otwórz szczegóły: .*, Lekcja, /,
  });
  const sheet = page.getByRole("dialog");
  let found = false;
  for (const weeksBack of [0, 1, 2]) {
    const day = new Date();
    day.setDate(day.getDate() - 1 - weeksBack * 7);
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    await page.goto(`${CALENDAR_PATH}?dzien=${iso}`);
    await page.waitForLoadState("networkidle");
    for (const candidate of await lessons.all()) {
      await candidate.click();
      if (
        await sheet
          .getByText("Czeka na wpis")
          .isVisible({ timeout: 2_000 })
          .catch(() => false)
      ) {
        found = true;
        break;
      }
      await page.keyboard.press("Escape");
    }
    if (found) break;
  }
  expect(
    found,
    "seed demo nie ma potwierdzonej jazdy po terminie u instruktora",
  ).toBe(true);

  const close = page.getByRole("button", { name: "Zakończ", exact: true });
  await expect(close).toBeVisible();
  await close.click();
  await expect(
    page.getByRole("dialog", { name: "Zakończ jazdę" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
});
