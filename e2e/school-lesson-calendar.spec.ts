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

test.describe("kalendarz jazd", () => {
  test("legend sits above the grid and the view switch changes the time axis", async ({ page }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAsOwner(page);
    await page.goto(CALENDAR_PATH);

    const legend = page.getByRole("group", { name: "Legenda kalendarza" });
    const weekGrid = page.getByRole("region", { name: "Tygodniowa oś czasu kalendarza" });
    await expect(legend).toBeVisible();
    await expect(weekGrid).toBeVisible();

    // The key belongs above the thing it decodes.
    const legendBox = await legend.boundingBox();
    const gridBox = await weekGrid.boundingBox();
    expect(legendBox && gridBox && legendBox.y < gridBox.y).toBe(true);

    // Pattern key: a read-only entry, not a filter chip.
    await expect(legend.getByText("Propozycja", { exact: true })).toBeVisible();
    await expect(legend.getByText("Nieobecność", { exact: true })).toBeVisible();

    const viewSwitch = page.getByRole("group", { name: "Widok kalendarza" });
    await expect(viewSwitch).toBeVisible();
    await expect(viewSwitch.getByRole("button", { name: "Tydzień" })).toHaveAttribute("aria-pressed", "true");

    await viewSwitch.getByRole("button", { name: "Dzień", exact: true }).click();
    await expect(page).toHaveURL(/widok=dzien/);
    await expect(page.getByRole("region", { name: "Dzienna oś czasu kalendarza" })).toBeVisible();
    await expect(weekGrid).toBeHidden();

    await viewSwitch.getByRole("button", { name: "Tydzień" }).click();
    await expect(weekGrid).toBeVisible();

    expect(await hasHorizontalOverflow(page)).toBe(false);
    const errors = telemetry.consoleErrors.filter((entry) => !entry.includes("401"));
    expect(errors, `Błędy konsoli:\n${errors.join("\n")}`).toEqual([]);
  });

  test("below md the calendar stays in the day view and offers no week", async ({ page }) => {
    await signInAsOwner(page);
    await page.setViewportSize({ width: 390, height: 780 });
    // Even an explicit week URL must not produce seven columns on a phone.
    await page.goto(`${CALENDAR_PATH}?widok=tydzien`);

    await expect(page.getByRole("region", { name: "Dzienna oś czasu kalendarza" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Tygodniowa oś czasu kalendarza" })).toBeHidden();
    await expect(page.getByRole("group", { name: "Widok kalendarza" })).toBeHidden();
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });

  test("on a phone one tap opens a free slot, and the shortcuts wait for the keyboard", async ({ page }) => {
    await signInAs(page, "student");
    await page.setViewportSize({ width: 390, height: 780 });
    await page.goto("/moje-kursy");
    const courses = await page
      .locator('a[href^="/moje-kursy/"]')
      .evaluateAll((links) => [
        ...new Set(
          links
            .map((link) => /^\/moje-kursy\/[0-9a-f-]{36}/.exec(link.getAttribute("href") ?? "")?.[0])
            .filter((href): href is string => Boolean(href)),
        ),
      ]);
    expect(courses.length, "seed demo nie ma żadnego kursu kursanta").toBeGreaterThan(0);

    // The demo puts the learner's free slot about a week ahead, so walk the days to it;
    // a closed course has no calendar and is skipped.
    const timeline = page.getByRole("region", { name: "Dzienna oś czasu kalendarza" });
    const slot = page.getByRole("button", { name: /Wolny termin/ }).first();
    let found = false;
    for (const course of courses) {
      for (let offset = 0; offset < 21 && !found; offset += 1) {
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
        found = (await slot.count()) > 0;
      }
      if (found) break;
    }
    expect(found, "seed demo nie ma wolnego terminu kursanta w trzech tygodniach").toBe(true);

    const shortcuts = page.getByText("Skróty kalendarza:");
    await slot.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(shortcuts).toBeHidden();

    await page.reload();
    await timeline.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(shortcuts).toBeVisible();
  });
});
