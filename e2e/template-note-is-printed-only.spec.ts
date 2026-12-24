import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The register and the reports to the starost end with the template line,
// "układ roboczy v1 … oczekuje na potwierdzenie praktyków OSK". On paper it dates
// the layout; on screen a school read it as an internal note. The printout keeps it.
for (const route of ["operacje/ksiazka-ewidencji", "operacje/zgloszenia"]) {
  test(`${route} keeps the template line for the printout only`, async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");
    await page.goto(`/szkoly/${slug}/${route}`);

    const note = page.getByText(/układ roboczy v1/).first();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(note).toBeHidden();

    await page.emulateMedia({ media: "print" });
    await expect(note).toBeVisible();
  });
}
