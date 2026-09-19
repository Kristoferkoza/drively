import { expect, test, type Locator, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug, hasHorizontalOverflow } from "./helpers";

// FORM-11. The sweep after the panel header. Two routes pass the header more
// than one action, and the shared pagination put four round buttons in a row
// that set no gap at all, which showed on every paginated list in the panel.
const NARROW = { width: 390, height: 844 };
const WIDE = { width: 1440, height: 900 };

/** The smallest space between any two of these controls, in either direction. */
async function smallestGap(controls: Locator[]) {
  const boxes = await Promise.all(controls.map((one) => one.boundingBox()));
  if (boxes.some((box) => box === null)) {
    throw new Error("every control has to be laid out to be measured");
  }

  let smallest = Number.POSITIVE_INFINITY;
  for (let index = 1; index < boxes.length; index += 1) {
    const previous = boxes[index - 1]!;
    const current = boxes[index]!;
    // Whichever way the row runs, the gap is the positive difference; a
    // wrapped row is measured vertically instead.
    const horizontal = current.x - (previous.x + previous.width);
    const vertical = current.y - (previous.y + previous.height);
    smallest = Math.min(smallest, Math.max(horizontal, vertical));
  }

  return Math.round(smallest);
}

async function openPanel(page: Page, route: string) {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/${route}`);
}

test("the pagination buttons do not touch", async ({ page }) => {
  await page.setViewportSize(WIDE);
  // The roster is the panel's longest list, so it always has a second page.
  await openPanel(page, "kursanci");

  const buttons = [
    "Przejdź do pierwszej strony",
    "Przejdź do poprzedniej strony",
    "Przejdź do następnej strony",
    "Przejdź do ostatniej strony",
  ].map((name) => page.getByRole("button", { name }).first());

  await expect(buttons[0]!).toBeVisible();
  expect(await smallestGap(buttons)).toBeGreaterThanOrEqual(2);
});

test("a header with two actions holds its gap at both widths", async ({
  page,
}) => {
  for (const viewport of [WIDE, NARROW]) {
    await page.setViewportSize(viewport);
    await openPanel(page, "lekcje/nadchodzace");

    const actions = [
      page.getByRole("button", { name: "Wpisz jazdę, która się odbyła" }),
      page.getByRole("button", { name: "Zaplanuj jazdę" }),
    ];
    await expect(actions[0]!).toBeVisible();

    expect(await smallestGap(actions)).toBeGreaterThanOrEqual(8);
    expect(await hasHorizontalOverflow(page)).toBe(false);
  }
});

test("the learner's own header keeps its two actions apart", async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  await signInAs(page, "student");
  await page.goto("/moje-kursy");

  const actions = [
    page.getByRole("link", { name: "Moje usługi" }),
    page.getByRole("link", { name: "Jazdy doszkalające" }),
  ];
  await expect(actions[0]!).toBeVisible();

  expect(await smallestGap(actions)).toBeGreaterThanOrEqual(8);
});
