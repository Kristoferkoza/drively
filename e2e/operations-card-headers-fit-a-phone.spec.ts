import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug, hasHorizontalOverflow } from "./helpers";

// AUD-74. The queue cards kept their full-list button beside the title at any
// width, so on a phone the button took the row and the title broke mid-word.
const CARDS = [
  { route: "kolejka", title: "Kolejka do instruktora" },
  { route: "rozliczenia", title: "Do potwierdzenia" },
] as const;

const cardHeader = async (page: Page, title: string) => {
  const heading = page.getByRole("heading", { name: title, exact: true });
  await expect(heading).toBeVisible();
  const header = heading.locator(
    "xpath=ancestor::*[contains(@class, 'justify-between')][1]",
  );
  const action = header.getByRole("link").first();
  await expect(action).toBeVisible();
  const headingBox = await heading.boundingBox();
  const actionBox = await action.boundingBox();
  if (!headingBox || !actionBox)
    throw new Error("the title and its action must be laid out");
  return { heading, headingBox, actionBox };
};

test("at 390 px each operations card shows its whole title with the full-list button below it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  for (const { route, title } of CARDS) {
    await page.goto(`/szkoly/${slug}/operacje/${route}`);
    const { heading, headingBox, actionBox } = await cardHeader(page, title);

    // A word broken mid-way lays out as two rectangles.
    expect(
      await heading.evaluate((node) => {
        const text = node.firstChild;
        if (!text?.textContent) return ["no text"];
        const broken: string[] = [];
        let start = 0;
        for (const word of text.textContent.split(" ")) {
          const range = document.createRange();
          range.setStart(text, start);
          range.setEnd(text, start + word.length);
          if (range.getClientRects().length > 1) broken.push(word);
          start += word.length + 1;
        }
        return broken;
      }),
    ).toEqual([]);
    expect(actionBox.x).toBeGreaterThanOrEqual(0);
    expect(actionBox.x + actionBox.width).toBeLessThanOrEqual(390);
    expect(actionBox.y).toBeGreaterThanOrEqual(
      headingBox.y + headingBox.height,
    );
    expect(await hasHorizontalOverflow(page)).toBe(false);
  }
});

test("on a desktop the full-list button stays beside the card title", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/operacje/kolejka`);
  const { headingBox, actionBox } = await cardHeader(
    page,
    "Kolejka do instruktora",
  );

  expect(actionBox.y).toBeLessThan(headingBox.y + headingBox.height);
  expect(actionBox.x).toBeGreaterThan(headingBox.x + headingBox.width);
});

// AUDPO-07. The proposals card is the whole proposals tab, so it offers no full
// list of its own (it used to send the reader to every learner).
test("the proposals tab card has no full-list button pointing elsewhere", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/operacje/propozycje`);

  const heading = page.getByRole("heading", {
    name: "Propozycje instruktora",
    exact: true,
  });
  await expect(heading).toBeVisible();
  const header = heading.locator(
    "xpath=ancestor::*[contains(@class, 'justify-between')][1]",
  );
  await expect(header.getByRole("link")).toHaveCount(0);
});
