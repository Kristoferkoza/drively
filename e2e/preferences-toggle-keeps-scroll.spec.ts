import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";
import { submitRevalidatingAction } from "./helpers";

/*
 * Reported on 2026-08-31: toggling "Pokaż sekcję nauki" scrolled the page back
 * to the top, so toggling it again meant scrolling down for it once more.
 *
 * The dashboard layout wraps everything in a nav-state provider that used to
 * re-seed itself with a `key`. That threw away and rebuilt the whole subtree,
 * including the scrolling container holding the page, and a fresh DOM node
 * starts at scrollTop 0.
 *
 * The two assertions belong together. Scroll surviving means nothing on its
 * own: it also survives when the toggle does nothing at all. The navigation
 * has to change too, which is what the re-seeding is for.
 */
const state = (page: import("@playwright/test").Page) =>
    page.evaluate(() => {
        const scroller = document.querySelector("#main-content")
            ?.parentElement as HTMLElement | null;
        return {
            scrollTop: scroller ? Math.round(scroller.scrollTop) : -1,
            navHasTheory: [...document.querySelectorAll("aside a, nav a")].some(
                (link) => link.textContent?.includes("Nauka teorii"),
            ),
        };
    });

test("toggling the learning section keeps the reader where they were", async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signInAs(page, "student");
    await page.goto("/profil/preferencje");

    const toggle = page
        .getByRole("switch", { name: /Pokaż sekcję nauki/i })
        .first();
    await expect(toggle).toBeVisible();
    await toggle.scrollIntoViewIfNeeded();

    const before = await state(page);
    expect(before.scrollTop, "the toggle has to sit below the fold").toBeGreaterThan(0);

    await submitRevalidatingAction(page, () => toggle.click());
    await expect
        .poll(async () => (await state(page)).navHasTheory, { timeout: 15000 })
        .toBe(!before.navHasTheory);
    expect((await state(page)).scrollTop, "the page jumped").toBe(before.scrollTop);

    // Toggling back is the half the report was actually about.
    await submitRevalidatingAction(page, () => toggle.click());
    await expect
        .poll(async () => (await state(page)).navHasTheory, { timeout: 15000 })
        .toBe(before.navHasTheory);
    expect((await state(page)).scrollTop, "the page jumped on the way back").toBe(
        before.scrollTop,
    );
});
