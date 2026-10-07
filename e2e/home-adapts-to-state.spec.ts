import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";
import { signInWithCredentials } from "./helpers";

/*
 * The home screen used to fetch learner data only and branch on nothing but
 * "has a course", so a school employee was shown a learner's dashboard, greeted
 * as "Kursancie" when their account had no first name, and asked whether it was
 * time for another driving lesson.
 *
 * It is composed from what a person has now: where they work, whether they are
 * enrolled, whether they have opened theory. No role is involved, and somebody
 * who is both a learner and staff gets both blocks.
 */
const NEVER_SAY = [/Kursancie/, /Czas na kolejną jazdę/];

const expectNoLearnerAssumptions = async (page: import("@playwright/test").Page) => {
    for (const phrase of NEVER_SAY) {
        await expect(page.getByText(phrase)).toHaveCount(0);
    }
};

test("a learner gets the course block, not a dashboard of zeros", async ({ page }) => {
    await signInAs(page, "student");
    await page.goto("/strona-glowna");

    await expect(page.getByRole("heading", { name: /^Dzień dobry/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Twój kurs" })).toHaveCount(0);
    await expect(page.getByText("TWÓJ KURS")).toBeVisible();
    await expectNoLearnerAssumptions(page);
});

test("an employee is never addressed as a learner", async ({ page }) => {
    await signInAs(page, "instructor");
    await page.goto("/strona-glowna");

    await expect(page.getByRole("heading", { name: "Twoja praca" })).toBeVisible();
    await expectNoLearnerAssumptions(page);
});

test("exactly one block carries the section marker", async ({ page }) => {
    // DESIGN.md allows one marked card per view, and the home screen gives it
    // to whichever block came out on top.
    await signInAs(page, "student");
    await page.goto("/strona-glowna");

    const marked = await page.evaluate(
        () => document.querySelectorAll('[data-slot="card"].overflow-hidden').length,
    );

    expect(marked).toBe(1);
});

test("a fresh account is offered a way in, not empty counters", async ({ page }) => {
    await signInWithCredentials(page, {
        email: "new@drively.com",
        password: "StrongPass123!",
    });
    await page.goto("/strona-glowna");

    await expect(page.getByRole("heading", { name: "Od czego zaczniemy?" })).toBeVisible();
    // The search is switched off in the pilot (SCOPE-01), so its entry must go
    // with it rather than open on a 404.
    await expect(page.getByRole("link", { name: "Znajdź kurs" })).toHaveCount(0);
    // Every entry is reachable: somebody who already holds a PKK, or who passed
    // the state theory exam, must not be walked through step one.
    await expect(page.getByRole("link", { name: "Zacznij naukę" })).toBeVisible();
    await expectNoLearnerAssumptions(page);
});

test("an employee sees what their school needs from them", async ({ page }) => {
    // Sub-blocks appear only when the number behind them is not zero, so an
    // office member gets the school and the way in while somebody carrying
    // lessons gets their day. Neither is classified to make that happen.
    await signInAs(page, "instructor");
    await page.goto("/strona-glowna");

    const work = page.locator('[data-slot="card"]').filter({ hasText: "Twoja praca" });
    await expect(work).toBeVisible();
    await expect(
        work.getByRole("link", { name: "Przejdź do panelu szkoły" }).first(),
    ).toBeVisible();
    await expect(work.getByText(/Do domknięcia:/)).toBeVisible();
});

test("Start and the lessons overview count an instructor's day the same way", async ({ page }) => {
    // "Dziś" is the lessons still ahead or under way, on Start and in the school.
    await signInAs(page, "instructor");
    await page.goto("/strona-glowna");

    const work = page.locator('[data-slot="card"]').filter({ hasText: "Twoja praca" });
    await expect(work).toBeVisible();
    const dayBadge = work.getByText(/^Dziś\s\d+/);
    const onStart =
        (await dayBadge.count()) > 0
            ? Number(/Dziś\s(\d+)/.exec((await dayBadge.first().textContent()) ?? "")?.[1])
            : 0;

    const schoolHref = await work
        .getByRole("link", { name: "Przejdź do panelu szkoły" })
        .first()
        .getAttribute("href");
    await page.goto(`${schoolHref}/lekcje`);
    const overview = page.getByText(/^\d+\slekcj\S*\sdzisiaj/).first();
    await expect(overview).toBeVisible();
    const inSchool = Number(/^(\d+)/.exec((await overview.textContent()) ?? "")?.[1]);

    expect(inSchool).toBe(onStart);
});
