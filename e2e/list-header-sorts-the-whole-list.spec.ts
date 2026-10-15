import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// A sortable header writes `sortowanie` into the address and the server returns
// the reordered list, so the proof is the address plus the order of the rows.

// "1 200,50 zł", "1,5" or "-" (nothing owed) read as numbers.
const readNumber = (text: string) =>
  Number(text.replace(/[^\d,]/g, "").replace(",", ".") || 0);

const readColumn = async (page: Page, header: string) => {
  const table = page.getByRole("table");
  const headers = (await table.getByRole("columnheader").allTextContents()).map(
    (text) => text.trim(),
  );
  const column = headers.indexOf(header);
  expect(column, `the table has a "${header}" column`).toBeGreaterThanOrEqual(
    0,
  );
  const rows = table.getByRole("row").filter({ has: page.getByRole("cell") });
  const cells = await rows.evaluateAll(
    (elements, index) =>
      elements.map(
        (row) => row.querySelectorAll("td")[index]?.textContent ?? "",
      ),
    column,
  );
  return cells.map(readNumber);
};

const isOrdered = (values: number[], direction: "asc" | "desc") =>
  values.every((value, index) =>
    index === 0
      ? true
      : direction === "desc"
        ? values[index - 1] >= value
        : values[index - 1] <= value,
  );

test.describe("a sortable list header", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("orders payments by what is owed, then reverses", async ({ page }) => {
    await signInAs(page, "owner");
    const schoolSlug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${schoolSlug}/finanse/platnosci`);
    const header = page.getByRole("columnheader", { name: "Zaległość" });
    await expect(header).not.toHaveAttribute("aria-sort");

    await header.getByRole("button").click();
    await expect(page).toHaveURL(/sortowanie=outstanding-desc/);
    await expect(header).toHaveAttribute("aria-sort", "descending");
    await expect
      .poll(async () => isOrdered(await readColumn(page, "Zaległość"), "desc"))
      .toBe(true);
    const descending = await readColumn(page, "Zaległość");
    expect(descending[0], "the largest debt leads the list").toBeGreaterThan(0);

    await header.getByRole("button").click();
    await expect(page).toHaveURL(/sortowanie=outstanding-asc/);
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await expect
      .poll(async () => isOrdered(await readColumn(page, "Zaległość"), "asc"))
      .toBe(true);
  });

  test("starts the workload with the most free hours", async ({ page }) => {
    await signInAs(page, "owner");
    const schoolSlug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${schoolSlug}/pracownicy/obciazenie`);
    await expect(
      page.getByRole("columnheader", { name: "Wolne godziny" }),
    ).toHaveAttribute("aria-sort", "descending");
    expect(isOrdered(await readColumn(page, "Wolne godziny"), "desc")).toBe(
      true,
    );
  });
});

test.describe("sorting a card list on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the workload picks its order from a field", async ({ page }) => {
    await signInAs(page, "owner");
    const schoolSlug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${schoolSlug}/pracownicy/obciazenie`);
    await page.getByRole("combobox", { name: "Sortowanie" }).click();
    await page
      .getByRole("option", { name: "Kolejka kursantów: malejąco" })
      .click();
    await expect(page).toHaveURL(/sortowanie=queue-desc/);
  });
});
