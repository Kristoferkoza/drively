import { expect, test, type Locator, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// POKAZ-06. A course in "Zaplanuj jazdę" is labelled with the learner, the
// category, the start date and, last, the overdue amount. The label used to push
// its field under the next one and the dialog past a phone's edge, hiding the
// one part that asks for attention. The fix sits in the shared select, form
// field and dialog, so the exam dialog is measured too.

async function openDialog(page: Page, route: string, trigger: string) {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/${route}`);
  await page.getByRole("button", { name: trigger }).first().click();

  const dialog = page.getByRole("dialog").last();
  await expect(dialog).toBeVisible();
  // The dialog zooms in from `scale(0.95)`; a box measured mid-flight is short.
  await expect(dialog).toHaveCSS("transform", "none");
  return dialog;
}

async function dialogFitsTheScreen(dialog: Locator, width: number) {
  const box = await dialog.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      overflow: element.scrollWidth - element.clientWidth,
    };
  });
  expect(box.left).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(width);
  expect(box.overflow).toBeLessThanOrEqual(0);
}

for (const width of [1440, 390]) {
  test(`at ${width} px a course with an overdue amount stays inside its field`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const dialog = await openDialog(
      page,
      "lekcje/nadchodzace",
      "Zaplanuj jazdę",
    );

    // The list is labelled like its field, so the field is asked for by role and
    // measured once the list has closed.
    const field = dialog.getByRole("combobox", {
      name: "Kursant lub saldo godzin",
    });
    await field.click();
    await page
      .getByRole("option", { name: /Zaległość/ })
      .first()
      .click();
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(field).toContainText("Zaległość");

    const box = await field.boundingBox();
    const neighbour = await dialog
      .getByLabel("Instruktor", { exact: true })
      .boundingBox();
    const content = await dialog.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.right - parseFloat(getComputedStyle(element).paddingRight);
    });
    expect(box && neighbour).toBeTruthy();
    // Beside the instructor on a wide screen, above it on a phone: never under it.
    const overlapsVertically =
      neighbour!.y < box!.y + box!.height &&
      box!.y < neighbour!.y + neighbour!.height;
    if (overlapsVertically) {
      expect(
        box!.x + box!.width,
        JSON.stringify({ box, neighbour }),
      ).toBeLessThanOrEqual(neighbour!.x);
    }
    expect(box!.x + box!.width).toBeLessThanOrEqual(content + 0.5);
    expect(
      await field.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
    await dialogFitsTheScreen(dialog, width);
  });
}

test("on a phone the internal exam dialog fits the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const dialog = await openDialog(page, "kursanci/egzaminy", "Dodaj egzamin");

  await dialogFitsTheScreen(dialog, 390);
});
