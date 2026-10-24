import { expect, request, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { demoStudent } from "./helpers";

const BACKEND = process.env.DRIVELY_E2E_BACKEND_URL ?? "http://127.0.0.1:8000";

/*
 * Reported on 2026-08-31: toggling "Pokaż sekcję nauki" scrolled the page back
 * to the top, so toggling it again meant scrolling down for it once more.
 *
 * The dashboard layout wraps everything in a nav-state provider that used to
 * re-seed itself with a `key`. That threw away and rebuilt the whole subtree,
 * including the scrolling container holding the page, and a fresh DOM node
 * starts at scrollTop 0.
 *
 * Scroll surviving means nothing on its own: it also survives when the toggle
 * does nothing at all. The navigation has to change too, which is what the
 * re-seeding is for, so every check here waits for the nav first.
 */
const state = (page: Page) =>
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

/** Opens the preferences with the toggle below the fold, as a reader finds it. */
async function readerAtTheToggle(page: Page) {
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
    return { toggle, before };
}

/** Waits for the revalidated tree, then for the place the reader was in. */
async function expectNavFlippedAndScrollKept(
    page: Page,
    navHasTheory: boolean,
    scrollTop: number,
    message: string,
) {
    await expect
        .poll(async () => (await state(page)).navHasTheory, { timeout: 15000 })
        .toBe(navHasTheory);
    await expect
        .poll(async () => (await state(page)).scrollTop, { message, timeout: 10000 })
        .toBe(scrollTop);
}

// Specs that run later read the demo learner's Start with the section shown, as seeded.
test.afterEach(async () => {
    const api = await request.newContext({ baseURL: BACKEND });
    const token = await api.post("/api/v1/auth/token/", { data: demoStudent });
    const saved = await api.patch("/api/v1/auth/preferences/", {
        headers: { Authorization: `Bearer ${(await token.json()).access}` },
        data: { showLearningSection: true },
    });
    expect(saved.ok()).toBe(true);
    await api.dispose();
});

test("toggling the learning section off keeps the reader where they were", async ({
    page,
}) => {
    const { toggle, before } = await readerAtTheToggle(page);

    await toggle.click();
    await expectNavFlippedAndScrollKept(
        page,
        !before.navHasTheory,
        before.scrollTop,
        "the page jumped",
    );
});

test("toggling the learning section back keeps the reader where they were", async ({
    page,
}) => {
    // The half the report was actually about, and the half that is still broken.
    // Turning the section back on lengthens the navigation, and often enough the
    // offset is put back against the shorter document and then left there: 61
    // where 181 was expected, in two runs out of five with two workers, and not
    // once in six runs with one. It does not recover given twenty seconds, so it
    // is a lost place rather than a slow one.
    //
    // It was invisible until the QA-33 workaround came out of the suite, because
    // that helper fetched the action's response and handed it over whole, which
    // is not how the response arrives for a reader.
    //
    // Accepted as it stands, by the owner's ruling: measurement cleared our code
    // (no scrollTop, scrollIntoView or focus call, no resize, no anchoring, no
    // router.refresh), the jump is a single 120 px scroll under an artificial
    // load, and the remaining lead points at the framework. The fixme is the
    // record; it comes out when a reader reports the jump or the framework moves.
    test.fixme();

    const { toggle, before } = await readerAtTheToggle(page);

    await toggle.click();
    await expectNavFlippedAndScrollKept(
        page,
        !before.navHasTheory,
        before.scrollTop,
        "the page jumped",
    );

    await toggle.click();
    await expectNavFlippedAndScrollKept(
        page,
        before.navHasTheory,
        before.scrollTop,
        "the page jumped on the way back",
    );
});
