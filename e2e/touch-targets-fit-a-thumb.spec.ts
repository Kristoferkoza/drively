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
          // switch so the value reaches a form post. It is `aria-hidden` and
          // untabbable, it sits under the real control, and it keeps the
          // browser's own 13 px until a stylesheet lands, so counting it means
          // measuring an element no thumb can reach and no user can see.
          return (
            node.getAttribute("aria-hidden") !== "true" &&
            node.getAttribute("tabindex") !== "-1"
          );
        })
        .map((node) => {
          const own = node.getBoundingClientRect();
          const label = node.id
            ? document.querySelector(`label[for="${node.id}"]`)
            : null;
          const labelBox = label?.getBoundingClientRect();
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
            width: Math.round(Math.max(own.width, labelBox?.width ?? 0)),
            height: Math.round(Math.max(own.height, labelBox?.height ?? 0)),
          };
        })
        .filter(
          (target) =>
            target.height < minimum || target.width < minimum,
        ),
    { selector: INTERACTIVE, minimum: MIN_TOUCH_TARGET },
  );
}

test.describe("no control on a phone is smaller than a thumb", () => {
  test.use({ viewport: PHONE });

  test("the formalities checklist, eleven checkboxes deep", async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${slug}/kursanci`);
    // By the uuid, not by position: the same list carries its own tab links
    // (`/kursanci/eksport` and friends), and picking one of those lands on a
    // page with no checklist on it at all.
    const students = await page
      .locator('a[href*="/kursanci/"]')
      .evaluateAll((links) => [
        ...new Set(
          links
            .map((link) => link.getAttribute("href") ?? "")
            .filter((value) => /\/kursanci\/[0-9a-f-]{36}$/.test(value)),
        ),
      ]);
    expect(
      students.length,
      "seed demo nie ma żadnego kursanta na liście szkoły",
    ).toBeGreaterThan(0);

    // Walk the list rather than trusting the first entry. A closed course has
    // no checklist to measure, and whether the first student's course is still
    // open depends on which other specs ran before this one against the same
    // database.
    let measured = false;
    for (const href of students.slice(0, 5)) {
      await page.goto(`${href}/formalnosci`);
      if ((await page.getByRole("checkbox").count()) === 0) continue;
      expect(await undersizedTargets(page)).toEqual([]);
      measured = true;
      break;
    }
    expect(
      measured,
      "żaden z pierwszych pięciu kursantów nie ma otwartej checklisty formalności",
    ).toBe(true);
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
