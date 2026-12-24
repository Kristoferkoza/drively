import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";

// POKAZ-28: the course card with its progress belongs to the overview; on a phone it
// filled the first screen of every other tab, and it repeated the page's title.
test("only the course overview carries the progress card, and the title appears once", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/moje-kursy");
  const course = await page
    .locator('a[href^="/moje-kursy/"]')
    .evaluateAll((links) =>
      links
        .map(
          (link) =>
            /^\/moje-kursy\/[0-9a-f-]{36}/.exec(
              link.getAttribute("href") ?? "",
            )?.[0],
        )
        .find((href): href is string => Boolean(href)),
    );
  expect(course, "seed demo nie ma żadnego kursu kursanta").toBeTruthy();

  await page.goto(course!);
  await expect(page.getByText("Postęp kursu", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Kat\. / })).toHaveCount(1);

  for (const tab of ["jazdy", "formalnosci", "egzaminy", "wiadomosci"]) {
    await page.goto(`${course}/${tab}`);
    await expect(page.getByRole("heading", { name: /^Kat\. / })).toHaveCount(1);
    await expect(page.getByText("Postęp kursu", { exact: true })).toHaveCount(
      0,
    );
  }
});
