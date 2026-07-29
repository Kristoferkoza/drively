import { expect, test } from "@playwright/test";
import { demoOwner, hasHorizontalOverflow, trackPageTelemetry } from "./helpers";

// Browser QA for the lesson calendar reshaped onto the accepted mockup
// (docs/design/02-kalendarz.html, task L26-AUD-02): legend row above the grid,
// day/week switch driven by the URL, and the day view as a hard floor below md.

const CALENDAR_PATH = "/szkoly/warszawa-autowera/lekcje/kalendarz";

async function signInAsOwner(page: import("@playwright/test").Page) {
  await page.goto("/logowanie");
  await page.getByRole("textbox", { name: "Adres e-mail" }).fill(demoOwner.email);
  await page.getByRole("textbox", { name: "Hasło" }).fill(demoOwner.password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL(/strona-glowna/, { timeout: 30000 });
}

test.describe("kalendarz jazd", () => {
  test("legenda stoi nad siatką, a przełącznik widoku zmienia oś czasu", async ({ page }) => {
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

  test("poniżej md kalendarz zostaje w widoku dnia i nie oferuje tygodnia", async ({ page }) => {
    await signInAsOwner(page);
    await page.setViewportSize({ width: 390, height: 780 });
    // Even an explicit week URL must not produce seven columns on a phone.
    await page.goto(`${CALENDAR_PATH}?widok=tydzien`);

    await expect(page.getByRole("region", { name: "Dzienna oś czasu kalendarza" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Tygodniowa oś czasu kalendarza" })).toBeHidden();
    await expect(page.getByRole("group", { name: "Widok kalendarza" })).toBeHidden();
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });
});
