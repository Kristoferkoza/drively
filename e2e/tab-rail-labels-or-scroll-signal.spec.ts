import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The school section has nine tabs, and at 1440 px the last one showed only its
// icon: the rail scrolled with nothing saying so. A tab must show its whole
// label, or the rail must carry the arrow on the edge that still hides tabs.
const WIDTHS = [1024, 1440, 1920];

test("every school section tab shows its label or the rail says it scrolls", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/szkoly/${slug}/szkola/dane`);
    const nav = page.getByRole("navigation", { name: "Zakładki: Szkoła" });
    await expect(nav.getByRole("link").first()).toBeVisible();

    const report = await nav.evaluate((element) => {
      const rail = element.querySelector("ul")!;
      const box = rail.getBoundingClientRect();
      const labels = Array.from(rail.querySelectorAll("a > span:not([class])"));
      const clipped = { start: false, end: false };
      for (const label of labels) {
        const edges = label.getBoundingClientRect();
        if (edges.left < box.left - 0.5) clipped.start = true;
        if (edges.right > box.right + 0.5) clipped.end = true;
      }
      const signal = (edge: string) => {
        const arrow = element.querySelector<HTMLElement>(
          `[data-tab-rail-scroll="${edge}"]`,
        );
        return Boolean(arrow && arrow.getBoundingClientRect().width > 0);
      };
      return {
        labels: labels.length,
        clipped,
        signal: { start: signal("start"), end: signal("end") },
      };
    });

    expect(report.labels, `labels at ${width}px`).toBeGreaterThan(0);
    if (report.clipped.end) {
      expect(report.signal.end, `end arrow at ${width}px`).toBe(true);
    }
    if (report.clipped.start) {
      expect(report.signal.start, `start arrow at ${width}px`).toBe(true);
    }
  }
});
