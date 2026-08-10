import { expect, test } from "@playwright/test";

/*
 * Two fields asking two halves of one question look like one control.
 *
 * Reported and measured on 2026-08-10: the password field stood 62px tall next
 * to a 50px e-mail field. An addon stretches to the row, a button inside it
 * stretches with it, and the addon's own vertical padding was then added on top
 * of a control that already filled the height.
 *
 * The second test covers the other half of the same report: the focused control
 * painted a band over the icon to its left. The shared focus recipe is
 * `ring-2 ring-offset-2`, and the group is what should show focus, so the
 * control inside it must clear both the ring and its offset. Zeroing only the
 * width left the offset painting a 2px band in the background colour, and the
 * control begins exactly where the leading icon ends.
 */
const groupFor = (page: import("@playwright/test").Page, type: string) =>
  page
    .locator('[data-slot="input-group"]')
    .filter({ has: page.locator(`input[type=${type}]`) })
    .first();

test("the e-mail and password fields are the same height", async ({ page }) => {
  await page.goto("/logowanie", { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle").catch(() => {});

  const email = await groupFor(page, "email").boundingBox();
  const password = await groupFor(page, "password").boundingBox();

  expect(email, "e-mail field not found").not.toBeNull();
  expect(password, "password field not found").not.toBeNull();
  expect(
    Math.round(password!.height),
    "the show/hide button must not make its field taller than its neighbour",
  ).toBe(Math.round(email!.height));
});

test("a focused control paints nothing over its leading icon", async ({
  page,
}) => {
  await page.goto("/logowanie", { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.locator("input[type=password]").click();

  const offset = await page
    .locator("input[type=password]")
    .evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--tw-ring-offset-width"),
    );

  // Any non-zero offset here is a band drawn around the control, and the
  // control's left edge is where the icon ends.
  expect(offset.trim()).toBe("0px");
});
