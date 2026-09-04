import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug, hasHorizontalOverflow } from "./helpers";

// PROD-01. With no mobile release in 2026, the instructor documents a lesson in
// a phone browser at the kerb: opens the entry, signs it, records the learner's
// confirmation, and locks the card. That makes 390 px a working condition of the
// pilot rather than a matter of polish, and nothing measured it. The queue row
// assumed the flow was broken; the measurement found it already correct, so this
// test is what keeps it that way.
//
// The learner does not sign here: staff attest on their behalf, which is what
// `PANEL-06` exists to change. Nothing in this test should be read as evidence
// that the two-party signature of §8 ust. 1 is satisfied today.
//
// It measures and does not mutate. Signing and locking are irreversible without
// an amendment, so the test opens the confirmation and cancels: the geometry of
// the decision is what matters here, not the decision.
const PHONE = { width: 390, height: 844 };

// WCAG 2.5.5 (AAA). The repository's own primitives already target it:
// `buttonVariants` pins `max-sm:min-h-11` on the small variants exactly so a
// narrow screen cannot shrink a control below the thumb.
const MIN_TOUCH_TARGET = 44;

/**
 * Both dialogs zoom in from `scale(0.95)` and `toBeVisible` resolves mid-flight,
 * where a 44 px button measures 42. `transform: none` is the end of the
 * animation; a fixed sleep would only move the race.
 */
async function settled(locator: import("@playwright/test").Locator) {
  await expect(locator).toHaveCSS("transform", "none");
}

/** Every control a thumb can reach inside `root`, with both measured sides. */
async function touchTargets(root: import("@playwright/test").Locator) {
  return root.evaluate((element) =>
    [
      ...element.querySelectorAll(
        'button, a[href], input, select, textarea, [role="button"], [role="switch"], [role="checkbox"], [role="combobox"], [role="tab"]',
      ),
    ]
      .filter((node) => {
        const box = node.getBoundingClientRect();
        // A zero box is the desktop table that `sm:` hides, or a screen-reader
        // helper. Neither is reachable by a thumb, so neither is a target.
        return box.width > 0 && box.height > 0;
      })
      .map((node) => {
        const box = node.getBoundingClientRect();
        return {
          label: (
            node.getAttribute("aria-label") ??
            node.textContent ??
            node.tagName
          )
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 40),
          width: Math.round(box.width),
          height: Math.round(box.height),
        };
      }),
  );
}

/**
 * WCAG 2.5.5 measures a target on both sides, so this does too. Height alone
 * would wave through a 20x44 icon button, which is exactly the shape a narrow
 * screen produces.
 */
const tooSmall = (targets: { width: number; height: number }[]) =>
  targets.filter(
    (target) =>
      target.height < MIN_TOUCH_TARGET || target.width < MIN_TOUCH_TARGET,
  );

test("an instructor can document a lesson on a 390 px screen without a target smaller than a thumb", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await signInAs(page, "instructor");

  const slug = await firstSchoolSlug(page, "instructor");
  await page.goto(`/szkoly/${slug}/lekcje/do-uzupelnienia`);

  expect(await hasHorizontalOverflow(page)).toBe(false);

  // The desktop table renders the same triggers with a zero box, so the visible
  // card layout is the one a thumb can reach.
  const trigger = page
    .getByRole("button", { name: "Dokumentacja" })
    .filter({ visible: true })
    .first();
  // Named before it is used: a seed without a lesson to document would otherwise
  // fail on a click, which reads as a product defect rather than missing data.
  await expect(
    trigger,
    "seed demo nie ma żadnej lekcji z dokumentacją do otwarcia; uruchom seed_demo_data --with-synthetic-school-data",
  ).toBeVisible();
  await trigger.click();

  const dialog = page.getByRole("dialog").filter({ visible: true }).first();
  // Named, not just present: every assertion below would pass vacuously against
  // some other dialog that happened to be first in the tree.
  await expect(dialog).toContainText("Dokumentacja lekcji");
  await settled(dialog);

  const dialogBox = await dialog.boundingBox();
  expect(dialogBox).not.toBeNull();
  expect(dialogBox!.width).toBeLessThanOrEqual(PHONE.width);
  expect(dialogBox!.x).toBeGreaterThanOrEqual(0);

  const inDialog = await touchTargets(dialog);
  // A dialog that rendered nothing clickable would pass every assertion below
  // while proving nothing.
  expect(inDialog.length).toBeGreaterThan(0);
  expect(tooSmall(inDialog)).toEqual([]);

  expect(await hasHorizontalOverflow(page)).toBe(false);

  // The signature confirmation is the one screen the instructor reads while
  // standing at the car, so its two decisions are measured too. Which signature
  // is offered depends on how far the entry got, so the assertion is on whatever
  // signing action this entry exposes.
  // Whichever of the three this entry exposes. The button only opens the
  // confirmation: the write happens on the action inside it, which is why
  // cancelling below is enough to leave the entry untouched even when an
  // assertion between here and there fails.
  const signingAction = dialog
    .getByRole("button", {
      name: /Podpisz jako instruktor|Potwierdź podpis kursanta|Zablokuj wpis/,
    })
    .filter({ visible: true })
    .first();
  await signingAction.click();

  const confirmation = page.getByRole("alertdialog");
  await expect(confirmation).toBeVisible();
  await settled(confirmation);

  const confirmationBox = await confirmation.boundingBox();
  expect(confirmationBox).not.toBeNull();
  expect(confirmationBox!.width).toBeLessThanOrEqual(PHONE.width);
  expect(confirmationBox!.y).toBeGreaterThanOrEqual(0);
  expect(confirmationBox!.y + confirmationBox!.height).toBeLessThanOrEqual(
    PHONE.height,
  );

  const inConfirmation = await touchTargets(confirmation);
  expect(inConfirmation.length).toBeGreaterThan(0);
  expect(tooSmall(inConfirmation)).toEqual([]);

  // Leave the entry exactly as it was found.
  await confirmation.getByRole("button", { name: "Anuluj" }).click();
  await expect(confirmation).toBeHidden();
});
