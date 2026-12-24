import { expect, type Page } from "@playwright/test";

/**
 * The heading outline of a page, and what makes one sound: exactly one h1, and
 * no jump of more than one level.
 *
 * QA-09 measured this on three screens from the audit. QA-39 moved it here so
 * the accessibility scan can assert it on every route it already visits: axe
 * classes `heading-order` as best-practice rather than WCAG, so the scan's own
 * tag filter drops it, and an h1 that regresses to an h3 on the calendar or in
 * school operations stopped no gate at all.
 */
export type Heading = { level: number; text: string };

// Every heading that takes part in the outline: visually hidden ones included
// (a screen reader announces them), `display: none` ones excluded (it does not).
export const collectOutline = (page: Page): Promise<Heading[]> =>
  page.evaluate(() =>
    Array.from(
      document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]'),
    )
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        // An element with role="heading" and no aria-level is level 2 per ARIA.
        level: element.hasAttribute("aria-level")
          ? Number(element.getAttribute("aria-level"))
          : /^H[1-6]$/.test(element.tagName)
            ? Number(element.tagName.slice(1))
            : 2,
        text: (element.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 60),
      })),
  );

export const renderOutline = (outline: Heading[]) =>
  outline
    // `aria-level="0"` is invalid but reachable from a component, and an
    // indentation of -1 would throw a RangeError out of the renderer instead of
    // reporting the outline that is wrong.
    .map(
      (heading) =>
        `${"  ".repeat(Math.max(0, heading.level - 1))}h${heading.level} ${heading.text}`,
    )
    .join("\n");

// Soft, so a broken outline is reported without ending the test: the
// accessibility scan asserts the outline first and still has to run axe, and a
// route that is wrong twice over should say so in one run rather than reveal
// its second fault only after the first is fixed.
export const expectSoundOutline = (outline: Heading[], label: string) => {
  const rendered = renderOutline(outline);
  expect
    .soft(
      outline.filter((heading) => heading.level === 1),
      `${label}: exactly one h1\n${rendered}`,
    )
    .toHaveLength(1);
  outline.forEach((heading, index) => {
    if (index === 0) return;
    const previous = outline[index - 1];
    expect
      .soft(
        heading.level,
        `${label}: "${heading.text}" jumps from h${previous.level} to h${heading.level}\n${rendered}`,
      )
      .toBeLessThanOrEqual(previous.level + 1);
  });
};

export const settledOutline = async (page: Page, label: string) => {
  // Wait for the h1 rather than assert it. A page with no h1 yet is usually a
  // page still arriving, and a page with two resolves this locator to two
  // elements, which in strict mode throws before the outline is ever collected:
  // both would end the test on the wait instead of on the soft assertion below,
  // which is the one that names the fault and prints the tree.
  await page
    .getByRole("heading", { level: 1 })
    .first()
    .waitFor({ state: "visible", timeout: 15000 })
    .catch(() => {});
  await page.waitForLoadState("networkidle");
  const outline = await collectOutline(page);
  expectSoundOutline(outline, label);
  return outline;
};
