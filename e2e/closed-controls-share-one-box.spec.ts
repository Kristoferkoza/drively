import { expect, test, type Locator, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// FORM-16. The sweep after the option row. Four controls that open a list had
// three different closed states: the plain select and the one with a search box
// agreed on 48 px, while the multi-select and the date picker each sized
// themselves from their own padding, and the multi-select had no focus ring at
// all. All four now draw from `selectTriggerClassName`.
//
// The lesson window holds three of them side by side, which is where a user
// would have seen the difference; the fourth, the multi-select, sits in the
// service window next to a plain select.
async function boxGeometry(control: Locator) {
  return control.evaluate((element) => {
    const style = getComputedStyle(element);

    return {
      height: Math.round(element.getBoundingClientRect().height),
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      fontSize: style.fontSize,
      borderRadius: style.borderTopLeftRadius,
    };
  });
}

async function openDialog(page: Page, route: string, trigger: string) {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/${route}`);
  await page.getByRole("button", { name: trigger }).click();

  const dialog = page.getByRole("dialog").last();
  await expect(dialog).toBeVisible();
  // The dialog zooms in from `scale(0.95)`, and a box measured mid-flight is
  // a fraction short, which is enough to fail an equality on rounded pixels.
  await expect(dialog).toHaveCSS("transform", "none");

  return dialog;
}

test("the plain select, the searchable one and the date field draw one box", async ({
  page,
}) => {
  const dialog = await openDialog(
    page,
    "lekcje/nadchodzace",
    "Wpisz jazdę, która się odbyła",
  );

  const plain = await boxGeometry(
    dialog.getByLabel("Temat jazdy", { exact: true }),
  );
  const searchable = await boxGeometry(
    dialog.getByLabel("Instruktor", { exact: true }),
  );
  const date = await boxGeometry(
    dialog.getByRole("group", { name: "Data", exact: true }),
  );

  expect(searchable).toEqual(plain);
  // The typed date field keeps its right padding for the calendar button over it.
  expect({ ...date, paddingRight: plain.paddingRight }).toEqual(plain);
});

test("the multi-select draws the same box as the select beside it", async ({
  page,
}) => {
  const dialog = await openDialog(page, "finanse/uslugi", "Nowa usługa");

  const plain = await boxGeometry(
    dialog.getByLabel("Typ usługi", { exact: true }),
  );
  const multi = await boxGeometry(
    dialog.getByLabel("Kategorie prawa jazdy", { exact: true }),
  );

  expect(multi).toEqual(plain);
});
