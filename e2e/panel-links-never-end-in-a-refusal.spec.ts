import { expect, test } from "@playwright/test";

import { signInAs, type DemoRole } from "./auth-state";

const SCHOOL = "/szkoly/warszawa-autowera";
const UUID =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const MAX_PAGES = 150;

// Refusals a link may still lead to, each with its reason.
const KEPT_REFUSALS = new Set([
  // Analytics opens for both roles; docs/features/school-operations.md keeps
  // the receivables section visible as a refusal so the report is not a secret.
  "Należności są poza Twoim zakresem",
]);

// One address per shape: a second student card adds no new link to check.
const shapeOf = (href: string) => {
  const url = new URL(href, "http://localhost");
  url.searchParams.delete("strona");
  url.searchParams.delete("powrot");
  const query = url.searchParams.toString();
  return (url.pathname + (query ? `?${query}` : "")).replace(UUID, ":id");
};

// Walks every link inside the panel, so a tab, tile or row link a role cannot
// open fails here instead of in the next audit. Menus closed on load are not
// walked.
for (const role of ["instructor", "office"] as DemoRole[]) {
  test(`no panel link leads the ${role} to a refusal`, async ({ page }) => {
    test.setTimeout(10 * 60_000);
    await signInAs(page, role);

    const queue = [SCHOOL];
    const linkedFrom = new Map([[shapeOf(SCHOOL), "start"]]);
    const deadEnds: string[] = [];

    for (let visited = 0; queue.length && visited < MAX_PAGES; visited += 1) {
      const href = queue.shift()!;
      await page.goto(href);
      await page.locator("main").first().waitFor();

      // A client redirect can replace the document mid-read; read again then.
      let read: { refusals: string[]; links: string[] } | undefined;
      for (let attempt = 0; attempt < 4 && !read; attempt += 1) {
        read = await page
          .evaluate(() => ({
            refusals: [...document.querySelectorAll("h1, h2, h3")]
              .map((node) => (node.textContent ?? "").trim())
              .filter((text) => text.endsWith("poza Twoim zakresem")),
            links: [...document.querySelectorAll("a[href]")].map(
              (node) => node.getAttribute("href") ?? "",
            ),
          }))
          .catch(() => page.waitForTimeout(500).then(() => undefined));
      }
      expect(read, `could not read ${href}`).toBeDefined();

      for (const refusal of read!.refusals) {
        if (KEPT_REFUSALS.has(refusal)) continue;
        deadEnds.push(
          `${shapeOf(href)} (from ${linkedFrom.get(shapeOf(href))}): ${refusal}`,
        );
      }
      for (const link of read!.links) {
        if (!link.startsWith(SCHOOL) || /\/wydruk|\/eksport|#/.test(link)) {
          continue;
        }
        if (linkedFrom.has(shapeOf(link))) continue;
        linkedFrom.set(shapeOf(link), shapeOf(page.url()));
        queue.push(link);
      }
    }

    expect(deadEnds).toEqual([]);
  });
}
