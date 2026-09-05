import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// QA-01. A control and the label tied to it by `htmlFor` are one target: the
// label toggles the control, so the bigger of the two is what a thumb aims at.
// The checkbox stays 16 px and the switch 32x18 because growing them would turn
// a checklist into a row of tiles; the label carries the height instead.
//
// This measures rather than trusts. The height is applied only when the field
// has no description, on the reasoning that a described block is already tall,
// and reasoning is exactly the thing that goes stale. The sweep below is what
// turns that into a fact for every field on these two screens.
const PHONE = { width: 390, height: 844 };
const MIN_TOUCH_TARGET = 44;

const INTERACTIVE = [
  "button",
  "a[href]",
  "input:not([type=hidden])",
  "select",
  "textarea",
  '[role="button"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="combobox"]',
].join(", ");

/** Every reachable control on the page, measured together with its label. */
async function undersizedTargets(page: import("@playwright/test").Page) {
  return page.evaluate(
    ({ selector, minimum }) =>
      [...document.querySelectorAll(selector)]
        .filter((node) => {
          const box = node.getBoundingClientRect();
          if (box.width === 0 || box.height === 0) return false;
          // The desktop table renders the same controls with a zero box, and a
          // screen-reader helper is not something a thumb can reach.
          if (String(node.className).includes("sr-only")) return false;
          // Radix renders a hidden native input beside every checkbox and
          // switch so the value reaches a form post. It sits under the real
          // control at zero opacity and keeps the browser's own 13 px until a
          // stylesheet lands, so counting it means measuring something no
          // thumb can reach and no user can see.
          //
          // Invisible, not untabbable: `tabindex="-1"` was the first cut here
          // and it was wrong. A radio group moves focus with a roving
          // tabindex, so four of five rating stars carry `-1` while being
          // exactly the targets this test exists to measure.
          if (node.getAttribute("aria-hidden") === "true") return false;
          const style = getComputedStyle(node);
          // `visibility: hidden` still reports a real box, so it has to be
          // named here; `display: none` reports a zero one and is already gone.
          return (
            style.visibility !== "hidden" &&
            Number.parseFloat(style.opacity) > 0.01 &&
            style.pointerEvents !== "none"
          );
        })
        .map((node) => {
          const own = node.getBoundingClientRect();
          const label = node.id
            ? document.querySelector(`label[for="${node.id}"]`)
            : null;
          const labelBox = label?.getBoundingClientRect();

          // A control can be activated from more than one region: its own box,
          // the label tied to it by `htmlFor`, and an absolutely positioned
          // `::after` stretched with a negative inset. Each is a separate
          // rectangle and each is measured on its own.
          //
          // Not a per-axis maximum across them. Taking the widest width and
          // the tallest height composes a rectangle nothing actually occupies:
          // an 8 px control beside a 300x10 label would report 300x10, which
          // is neither region and could pass on a dimension no thumb can use.
          const after = getComputedStyle(node, "::after");
          // Three conditions, not two. An absolutely positioned pseudo-element
          // resolves its inset against the nearest ancestor that is not
          // `static`, so a control that lost `relative` keeps its inset
          // numbers unchanged while the reach they describe lands on an
          // ancestor instead. Trusting the numbers alone would credit a hit
          // area that is not on this control at all.
          const reaches =
            after.position === "absolute" &&
            after.content !== "none" &&
            getComputedStyle(node).position !== "static";
          // Read both axes. `-inset` sets them equal today, but `inset-x` and
          // `inset-y` do not, and one value doubled onto both would then be
          // measuring a rectangle that is not there. `auto` parses to NaN,
          // which loses every later comparison in silence and hands back the
          // bare control as if no reach had been declared, so it is floored
          // here rather than allowed to travel.
          const outset = (value: string) => {
            const parsed = -Number.parseFloat(value);
            return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
          };
          const outsetY = reaches ? outset(after.top) : 0;
          const outsetX = reaches ? outset(after.left) : 0;

          const regions = [
            { width: own.width, height: own.height },
            {
              width: own.width + 2 * outsetX,
              height: own.height + 2 * outsetY,
            },
            ...(labelBox
              ? [{ width: labelBox.width, height: labelBox.height }]
              : []),
          ];
          const biggest = regions.reduce((best, region) =>
            Math.min(region.width, region.height) >
            Math.min(best.width, best.height)
              ? region
              : best,
          );

          return {
            label: (
              node.getAttribute("aria-label") ??
              label?.textContent ??
              node.textContent ??
              node.tagName
            )
              .trim()
              .replace(/\s+/g, " ")
              .slice(0, 40),
            width: Math.round(biggest.width),
            height: Math.round(biggest.height),
          };
        })
        .filter((target) => target.height < minimum || target.width < minimum),
    { selector: INTERACTIVE, minimum: MIN_TOUCH_TARGET },
  );
}

/**
 * Distinct hrefs that end in `/<segment>/<uuid>`, in page order.
 *
 * By the uuid, not by position: these lists carry their own tab links
 * (`/kursanci/eksport` and friends) and picking one of those lands on a page
 * with none of the controls under test on it. Matched on the segment rather
 * than on the start of the href, because a student link is nested under the
 * school (`/szkoly/<slug>/kursanci/<uuid>`) while a course link is not.
 */
async function entityLinks(
  page: import("@playwright/test").Page,
  segment: string,
) {
  return page
    .locator(`a[href*="/${segment}/"]`)
    .evaluateAll(
      (links, pattern) => [
        ...new Set(
          links
            .map((link) => link.getAttribute("href") ?? "")
            .filter((value) => new RegExp(pattern).test(value)),
        ),
      ],
      `/${segment}/[0-9a-f-]{36}$`,
    );
}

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
      .then(() => true, () => false);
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

    // The form lives on the exams tab and only for a course still eligible to
    // be reviewed: one already reviewed, or with no practice behind it, shows
    // nothing to measure.
    await sweepFirstReady(
      page,
      courses,
      (course) => `${course}/egzaminy`,
      async () =>
        (await page.getByRole("radio", { name: /Wybierz ocenę/ }).count()) ===
        5,
      "żaden z kursów kursanta nie kwalifikuje się do opinii; seed potrzebuje --with-synthetic-reviews",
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

  test("the document export screen, where the only control is a switch", async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${slug}/kursanci/eksport`);
    await expect(page.getByRole("switch")).toBeVisible();

    expect(await undersizedTargets(page)).toEqual([]);
  });
});
