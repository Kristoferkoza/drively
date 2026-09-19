import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug, hasHorizontalOverflow } from "./helpers";

// FORM-01. The lessons header puts „Wpisz jazdę, która się odbyła" next to
// „Zaplanuj jazdę" and the two touched: `DashboardHeader` rendered whatever a
// route passed it in a plain `div`, with no row and no gap. The fix is in the
// shared header, so this measures the gap there rather than on one route.
const NARROW = { width: 390, height: 844 };

test("two actions in a panel header do not touch", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);

  const schedule = page.getByRole("button", { name: "Zaplanuj jazdę" });
  const backdated = page.getByRole("button", {
    name: "Wpisz jazdę, która się odbyła",
  });
  await expect(schedule).toBeVisible();
  await expect(backdated).toBeVisible();

  const first = await backdated.boundingBox();
  const second = await schedule.boundingBox();
  if (!first || !second)
    throw new Error("both header actions must be laid out");

  // Side by side on a desktop, so the gap is horizontal and it is the one the
  // header sets, not a margin somebody put on a button.
  // Whichever of the two sits on the left, the real gap is the positive
  // difference; the other one measures across both buttons and is negative.
  const gap = Math.round(
    Math.max(
      second.x - (first.x + first.width),
      first.x - (second.x + second.width),
    ),
  );
  expect(gap).toBeGreaterThanOrEqual(8);
});

test("a header with two actions wraps instead of overflowing a phone", async ({
  page,
}) => {
  await page.setViewportSize(NARROW);
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);
  await expect(
    page.getByRole("button", { name: "Zaplanuj jazdę" }),
  ).toBeVisible();

  expect(await hasHorizontalOverflow(page)).toBe(false);
});
