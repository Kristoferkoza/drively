import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";

/*
 * Requested on 2026-08-31: "Oznacz wszystko jako przeczytane" acts on the whole
 * screen, so it belongs on the line that names the screen rather than above the
 * first tile.
 *
 * `DashboardHeader` has always taken an actions slot, and other pages already
 * use it. This button could not reach it because the state it needs lives in a
 * hook that sat below the header, so the client boundary moved up one level.
 */
test("the mark-all action shares a row with the page title", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await signInAs(page, "student");
    await page.goto("/powiadomienia");

    const heading = page.getByRole("heading", { name: "Powiadomienia", level: 1 });
    const action = page.getByRole("button", { name: /Oznacz wszystkie/ });
    await expect(heading).toBeVisible();
    await expect(action).toBeVisible();

    const headingBox = await heading.boundingBox();
    const actionBox = await action.boundingBox();
    expect(headingBox).not.toBeNull();
    expect(actionBox).not.toBeNull();

    expect(
        actionBox!.y < headingBox!.y + headingBox!.height &&
            actionBox!.y + actionBox!.height > headingBox!.y,
        "the action dropped out of the title row",
    ).toBe(true);
    expect(
        actionBox!.x,
        "the action belongs after the title, not before it",
    ).toBeGreaterThan(headingBox!.x + headingBox!.width);
});
