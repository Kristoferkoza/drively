import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { entityLinks, firstSchoolSlug } from "./helpers";
import { MIN_TOUCH_TARGET, PHONE, undersizedTargets } from "./touch-targets";

// QA-01. A control and the label tied to it by `htmlFor` are one target: the
// label toggles the control, so the bigger of the two is what a thumb aims at.
// The checkbox stays 16 px and the switch 32x18 because growing them would turn
// a checklist into a row of tiles; the label carries the height instead.
//
// This measures rather than trusts. The height is applied only when the field
// has no description, on the reasoning that a described block is already tall,
// and reasoning is exactly the thing that goes stale. The sweep below is what
// turns that into a fact for every field on these two screens.

/**
 * Opens candidates in turn and sweeps the first one that actually renders the
 * screen under test.
 *
 * Neither of the two screens below can be reached by picking the first link:
 * a closed course has no checklist, an already-reviewed one has no rating
 * form, and which is which depends on what other specs did to the same
 * database first. Failing loudly when none of them qualifies is the point, so
 * a missing fixture reads as missing data rather than as a product defect.
 */
async function sweepFirstReady(
  page: import("@playwright/test").Page,
  candidates: string[],
  url: (candidate: string) => string,
  ready: () => Promise<boolean>,
  missing: string,
) {
  for (const candidate of candidates.slice(0, 5)) {
    await page.goto(url(candidate));
    // `goto` resolves on load, and the controls this looks for are drawn by
    // client components after hydration, so one immediate look answered "not
    // here" on a page that had the form a moment later and blamed the seed
    // (QA-14). A short poll tells absent from late; a candidate without the
    // form costs the wait once and is skipped as before.
    const isReady = await expect
      .poll(ready, { timeout: 5000 })
      .toBe(true)
      .then(
        () => true,
        () => false,
      );
    if (!isReady) continue;
    expect(await undersizedTargets(page)).toEqual([]);
    return;
  }
  expect(false, missing).toBe(true);
}

test.describe("no control on a phone is smaller than a thumb", () => {
  test.use({ viewport: PHONE });

  test("the formalities checklist, eleven checkboxes deep", async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${slug}/kursanci`);
    const students = await entityLinks(page, "kursanci");
    expect(
      students.length,
      "seed demo nie ma żadnego kursanta na liście szkoły",
    ).toBeGreaterThan(0);

    await sweepFirstReady(
      page,
      students,
      (student) => `${student}/formalnosci`,
      async () => (await page.getByRole("checkbox").count()) > 0,
      "żaden z pierwszych pięciu kursantów nie ma otwartej checklisty formalności",
    );
  });

  test("the learner's course page, where a 14 px icon carries a 44 px hit area", async ({
    page,
  }) => {
    await signInAs(page, "student");
    await page.goto("/moje-kursy");

    const [course] = await entityLinks(page, "moje-kursy");
    expect(course, "seed demo nie ma żadnego kursu kursanta").toBeTruthy();

    await page.goto(course);
    const hint = page.getByRole("button", {
      name: /Co oznaczają te liczby godzin/,
    });
    await expect(hint).toBeVisible();

    // The drawn button must stay small and the reach must be large, so both
    // are asserted: a fix that grew the button would pass one and fail the
    // other.
    const drawn = await hint.boundingBox();
    expect(drawn).not.toBeNull();
    expect(drawn!.width).toBeLessThan(20);

    // The pseudo-element must anchor to this button and no other. Measured
    // both ways: without `relative` the reach anchors to whatever ancestor is
    // positioned nearby, which on this page still happens to cover the four
    // corners below, so no hit test can tell the two apart. Here the
    // implementation is the contract, so it is asserted directly.
    await expect(hint).toHaveCSS("position", "relative");

    const reach = await hint.evaluate((node, minimum) => {
      const box = node.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const near = minimum / 2 - 2;
      const hits = (px: number, py: number) => {
        const under = document.elementFromPoint(px, py);
        return under === node || node.contains(under);
      };
      return {
        corners: [
          hits(x - near, y - near),
          hits(x + near, y - near),
          hits(x - near, y + near),
          hits(x + near, y + near),
        ],
        // A reach that grew without bound would still pass every corner, so
        // one point that must miss keeps the fix honest.
        farAway: hits(x, y + 120),
      };
    }, MIN_TOUCH_TARGET);

    expect(
      reach.corners,
      "róg obszaru 44x44 wokół ikony nie trafia w jej przycisk",
    ).toEqual([true, true, true, true]);
    expect(
      reach.farAway,
      "obszar dotyku sięga 120 px od ikony, czyli rozlał się poza zamierzony",
    ).toBe(false);
  });

  test("the course review form, five stars in a row", async ({ page }) => {
    await signInAs(page, "student");
    await page.goto("/moje-kursy");

    const courses = await entityLinks(page, "moje-kursy");
    expect(
      courses.length,
      "seed demo nie ma żadnego kursu kursanta",
    ).toBeGreaterThan(0);

    // The form lives on the course overview and only for a closed course not yet
    // reviewed: one already reviewed shows its review, one still running nothing.
    await sweepFirstReady(
      page,
      courses,
      (course) => course,
      async () =>
        (await page.getByRole("radio", { name: /Wybierz ocenę/ }).count()) ===
        5,
      "żaden z kursów kursanta nie jest zamknięty bez opinii; seed demo powinien mieć taki kurs",
    );
  });

  test("the weekly availability editor, seven day toggles in a column", async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");

    // The fourth target the audit named, and the one nothing was changed for:
    // the shared field and the button variants already carry the height. Swept
    // rather than argued about, because that claim lives in other files.
    await page.goto(`/szkoly/${slug}/szkola/moj-grafik`);
    await expect(page.getByRole("checkbox").first()).toBeVisible();

    expect(await undersizedTargets(page)).toEqual([]);
  });

  test("the document export screen, its scope select and date range", async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${slug}/kursanci/eksport`);
    await expect(
      page.getByRole("combobox", { name: "Zakres zestawienia" }),
    ).toBeVisible();

    expect(await undersizedTargets(page)).toEqual([]);
  });

  test("the learner's Start, its link to the remaining tasks", async ({
    page,
  }) => {
    await signInAs(page, "student");
    await page.goto("/strona-glowna");

    const remaining = /^(Zobacz \d+ pozostał|Odpowiedz na propozycję)/;
    await expect(
      page.getByRole("link", { name: remaining }).first(),
      "seed demo powinien dać kursantowi więcej niż jedno zadanie",
    ).toBeVisible();

    const small = await undersizedTargets(page);
    expect(small.filter((target) => remaining.test(target.label))).toEqual([]);
  });

  test("the account deletion page, its link inside a sentence", async ({
    page,
  }) => {
    await page.goto("/usuniecie-konta");
    await expect(
      page.getByRole("link", { name: "Profil → Akcje" }),
    ).toBeVisible();

    const small = await undersizedTargets(page);
    expect(small.filter((target) => target.label.startsWith("Profil"))).toEqual(
      [],
    );
  });

  test("the More sheet, three footer links stacked and thumb sized", async ({
    page,
  }) => {
    await signInAs(page, "student");
    await page.goto("/strona-glowna");
    await page.getByRole("button", { name: "Pokaż więcej widoków" }).click();
    const sheet = page.getByRole("dialog");
    const footer = sheet.getByRole("navigation", { name: "Nawigacja stopki" });
    const names = ["Regulamin", "Polityka prywatności", "Zgłoś problem"];
    for (const name of names) {
      await expect(footer.getByText(name, { exact: true })).toBeVisible();
    }
    // The sheet slides in from the bottom and the links are visible mid-flight,
    // where three reads one after another catch it at three heights.
    await expect(sheet).toHaveCSS("transform", "none");

    const small = await undersizedTargets(page);
    expect(small.filter((target) => names.includes(target.label))).toEqual([]);

    const tops = await Promise.all(
      names.map(async (name) => {
        const box = await footer.getByText(name, { exact: true }).boundingBox();
        return box?.y ?? -1;
      }),
    );
    expect(tops[0]).toBeLessThan(tops[1]);
    expect(tops[1]).toBeLessThan(tops[2]);
  });
});
