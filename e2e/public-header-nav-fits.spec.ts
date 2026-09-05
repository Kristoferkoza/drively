import { expect, test } from "@playwright/test";

/*
 * Reported on 2026-08-31: "przy szerokości ekranu około 1100px nagłówek wygląda
 * bardzo słabo". At that width all four Polish labels wrapped onto two lines.
 *
 * The nav was a flex item with nothing stopping it from shrinking below its
 * content, and the page padding grew from 40px to 64px at the very breakpoint
 * where the nav appeared, taking space away exactly when there was most to fit.
 * Measured: the row needs 1093px for one line, `lg` gives 1024.
 *
 * Below the width where it fits, the nav used to disappear with nothing in its
 * place, so four sections of the site were unreachable from the header.
 */
const WIDTHS = [360, 768, 1024, 1100, 1139, 1140, 1280, 1440];
const ONE_LINE_MAX_PX = 30;

test("the public header never wraps its nav and never hides it without a way back", async ({
  page,
}) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");

    const state = await page.evaluate(() => {
      const nav = document.querySelector("header nav");
      const trigger = document.querySelector('button[aria-label="Otwórz menu"]');
      const visible = (el: Element | null) =>
        Boolean(el) && getComputedStyle(el as Element).display !== "none";

      return {
        navVisible: visible(nav),
        triggerVisible: visible(trigger),
        labelHeights: [...(nav?.querySelectorAll("a") ?? [])].map((a) =>
          Math.round(a.getBoundingClientRect().height),
        ),
      };
    });

    // Exactly one of the two carries the sections at any width.
    expect(
      state.navVisible !== state.triggerVisible,
      `at ${width}px the header shows neither the nav nor a way to open it, or both`,
    ).toBe(true);

    for (const height of state.labelHeights) {
      expect(
        height,
        `at ${width}px a nav label wrapped onto a second line`,
      ).toBeLessThanOrEqual(ONE_LINE_MAX_PX);
    }
  }
});

test("the drawer reaches every section the wide header does", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Otwórz menu" }).click();

  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  // Two of the four sections are switched off in the pilot (SCOPE-01); the
  // drawer lists exactly what the wide header does, and nothing that is gone.
  await expect(drawer.getByRole("link")).toHaveText([
    "Egzamin teoretyczny",
    "Dla szkół jazdy",
  ]);
});
