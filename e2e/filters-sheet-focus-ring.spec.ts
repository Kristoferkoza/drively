import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";

/*
 * The filters sheet scrolls, and a scrolling box clips what sticks out of it.
 *
 * Reported on 2026-08-31: the focus ring on the city field was cut off at the
 * top and on the left, and every other field lost its left edge. The shared
 * recipe is `ring-2 ring-offset-2`, so a focused field paints 4px outside
 * itself. The wrapper carried `pr-1` only, and `overflow-y: auto` clips on both
 * axes (a box cannot scroll one axis and let the other overflow), so there was
 * nowhere for those 4px to go. Measured before the fix: 0px on the left for
 * every field and 0px above the first one.
 */
const RING_PX = 4;
const SEARCH = "/wyszukiwarka/szkoly?kategoria=B&miasto=Warszawa";

test("the filters sheet leaves room for a focus ring", async ({ page }) => {
  await signInAs(page, "student");
  await page.goto(SEARCH);
  await page.getByRole("button", { name: "Filtry" }).first().click();
  await expect(page.getByPlaceholder("Wpisz miasto")).toBeVisible();

  const gaps = await page.evaluate(() => {
    const sheet =
      document.querySelector('[data-slot="sheet-content"]') ??
      document.querySelector('[role="dialog"]');
    const scroller = sheet?.querySelector(".custom-scrollbar") as HTMLElement | null;
    if (!scroller) return null;

    // `overflow` clips at the padding box, that is inside the border.
    const box = scroller.getBoundingClientRect();
    const style = getComputedStyle(scroller);
    const clip = {
      left: box.left + parseFloat(style.borderLeftWidth),
      top: box.top + parseFloat(style.borderTopWidth),
      right: box.right - parseFloat(style.borderRightWidth),
    };

    return [...scroller.querySelectorAll("[data-slot=input-group], input")].map(
      (element) => {
        const rect = element.getBoundingClientRect();
        return {
          what: element.getAttribute("placeholder") ?? "grupa pola",
          left: rect.left - clip.left,
          right: clip.right - rect.right,
          top: rect.top - clip.top,
        };
      },
    );
  });

  expect(gaps, "the sheet has no scrolling container").not.toBeNull();
  expect(gaps!.length).toBeGreaterThan(0);

  for (const gap of gaps!) {
    expect(gap.left, `${gap.what}: the ring loses its left edge`).toBeGreaterThanOrEqual(RING_PX);
    expect(gap.right, `${gap.what}: the ring loses its right edge`).toBeGreaterThanOrEqual(RING_PX);
  }

  // Only the first field can be clipped at the top; the rest clear it by the
  // stack spacing alone.
  const topMost = gaps!.reduce((a, b) => (a.top <= b.top ? a : b));
  expect(topMost.top, `${topMost.what}: the ring loses its top edge`).toBeGreaterThanOrEqual(RING_PX);
});
