import { expect, test, type Locator } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// FORM-06. The panel drew the same control two ways: the list with a search box
// had shorter rows and smaller text than the list without one, because the row
// was written three times independently (`ui/select.tsx`,
// `SearchableOptionList.tsx`, `MultiSelect.tsx`). All three now render through
// `SelectOptionRow`, so this measures the two the owner put side by side.
//
// The lesson window is where both sit in one dialog: „Temat jazdy" is the plain
// list, „Instruktor" the one with a search box.
// Both lists zoom in from `scale(0.95)`, and `toBeVisible` resolves mid-flight,
// where the same 48 px row measures 47.4 in one and 47.6 in the other. Waiting
// for the end of the animation is what makes the two comparable at all.
async function settled(content: Locator) {
  await expect(content).toHaveCSS("transform", "none");
}

async function rowGeometry(option: Locator) {
  return option.evaluate((element) => {
    const style = getComputedStyle(element);

    return {
      height: Math.round(element.getBoundingClientRect().height),
      paddingTop: style.paddingTop,
      paddingBottom: style.paddingBottom,
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      fontSize: style.fontSize,
    };
  });
}

test("both option lists draw the same row", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);
  await page.getByRole("button", { name: "Zaplanuj jazdę" }).click();

  const dialog = page.getByRole("dialog").last();
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Temat jazdy", { exact: true }).click();
  await settled(page.locator('[data-slot="select-content"]'));
  const plainOption = page.getByRole("option").first();
  await expect(plainOption).toBeVisible();
  const plain = await rowGeometry(plainOption);
  await page.screenshot({
    path: ".claude/runtime/playwright/form06-plain-list.png",
  });
  await page.keyboard.press("Escape");

  await dialog.getByLabel("Instruktor", { exact: true }).click();
  await settled(page.locator('[data-slot="popover-content"]'));
  const searchableOption = page.getByRole("option").first();
  await expect(searchableOption).toBeVisible();
  const searchable = await rowGeometry(searchableOption);
  await page.screenshot({
    path: ".claude/runtime/playwright/form06-searchable-list.png",
  });

  // Reported as one difference, measured as four: height, both paddings and the
  // text size all came from a different place in each list.
  expect(searchable).toEqual(plain);
});
