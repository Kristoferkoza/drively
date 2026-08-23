import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";

// QA-DESIGN-043: AlertDialogContent had no height cap or internal scroll, so
// a tall dialog (delete-account: three warning paragraphs plus two fields)
// overflowed a 320x568 window with the page itself scroll-locked behind the
// overlay, leaving both decision buttons unreachable in either direction.
test("the delete-account dialog fits a 320x568 window and both decision buttons are reachable by scrolling the dialog itself", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await signInAs(page, "student");
  await page.goto("/profil/akcje");

  await page.getByRole("button", { name: "Usuń konto" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();

  const dialogBox = await dialog.boundingBox();
  expect(dialogBox).not.toBeNull();
  expect(dialogBox!.height).toBeLessThanOrEqual(568);

  const cancelButton = page.getByRole("button", { name: "Anuluj" });
  const confirmButton = dialog.getByRole("button", { name: "Usuń konto" });
  await cancelButton.scrollIntoViewIfNeeded();
  await confirmButton.scrollIntoViewIfNeeded();

  const cancelBox = await cancelButton.boundingBox();
  const confirmBox = await confirmButton.boundingBox();
  expect(cancelBox).not.toBeNull();
  expect(confirmBox).not.toBeNull();
  expect(cancelBox!.y).toBeGreaterThanOrEqual(0);
  expect(cancelBox!.y + cancelBox!.height).toBeLessThanOrEqual(568);
  expect(confirmBox!.y).toBeGreaterThanOrEqual(0);
  expect(confirmBox!.y + confirmBox!.height).toBeLessThanOrEqual(568);

  // The page behind the overlay must never need its own scroll: the card's
  // own reproduction found `window.scrollY` stuck at 0 even after
  // `window.scrollTo(0, 9999)`, so the dialog's own scroll is the only way
  // in either the broken or the fixed state.
  const pageScrollY = await page.evaluate(() => window.scrollY);
  expect(pageScrollY).toBe(0);
});
