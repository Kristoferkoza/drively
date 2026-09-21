import { expect, test, type Locator } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

test.use({ viewport: { width: 1440, height: 900 } });

const scrolls = (dialog: Locator) =>
  dialog.evaluate((element) => element.scrollHeight > element.clientHeight);

test("the new service dialog fits the screen, however many tiers it holds", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/finanse/uslugi`);

  await page.getByRole("button", { name: "Nowa usługa" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Nazwa usługi")).toBeVisible();
  expect(await scrolls(dialog)).toBe(false);

  // Six tiers in each list: the lists scroll inside, the dialog does not grow.
  const addTier = dialog.getByRole("button", { name: "Próg", exact: true });
  for (let tier = 0; tier < 6; tier += 1) {
    await addTier.nth(0).click();
    await addTier.nth(1).click();
  }
  await expect(dialog.getByPlaceholder("Od ilości")).toHaveCount(12);
  expect(await scrolls(dialog)).toBe(false);
});
