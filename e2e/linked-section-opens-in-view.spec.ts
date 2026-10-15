import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";

test.use({ viewport: { width: 390, height: 844 } });

// The schedule streams in after its loading skeleton, so the browser's own jump to
// the section landed only sometimes, and never after a reload.
for (const [segment, sectionId] of [
  ["urlopy", "urlopy"],
  ["dodatkowa-dostepnosc", "dodatkowe-terminy"],
]) {
  test(`the ${segment} address opens the schedule at its section, also after a reload`, async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const title = page.locator(`#${sectionId}`).getByRole("heading").first();

    await page.goto(`/szkoly/warszawa-autowera/szkola/${segment}`);
    await expect(page).toHaveURL(new RegExp(`/moj-grafik#${sectionId}$`));
    await expect(title).toBeInViewport();
    expect((await title.boundingBox())!.y).toBeLessThan(844 / 2);

    await page.reload();
    await expect(title).toBeInViewport();
    expect((await title.boundingBox())!.y).toBeLessThan(844 / 2);
  });
}
