import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { demoStudent, signInWithCredentials } from "./helpers";

// QA-09: the heading outline does not skip levels and every screen has exactly
// one h1. Three screens from the audit: a table caption at phone width (the
// card layout used to promote it to an h2 the desktop table never had), the
// relations tab of the profile (h3 cards straight under the page h1) and the
// consent gate (a card title with no h1 above it).

type Heading = { level: number; text: string };

// Every heading that takes part in the outline: visually hidden ones included
// (a screen reader announces them), `display: none` ones excluded (it does not).
const collectOutline = (page: Page): Promise<Heading[]> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]'))
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        // An element with role="heading" and no aria-level is level 2 per ARIA.
        level: element.hasAttribute("aria-level")
          ? Number(element.getAttribute("aria-level"))
          : /^H[1-6]$/.test(element.tagName)
            ? Number(element.tagName.slice(1))
            : 2,
        text: (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60),
      })),
  );

const renderOutline = (outline: Heading[]) =>
  outline.map((heading) => `${"  ".repeat(heading.level - 1)}h${heading.level} ${heading.text}`).join("\n");

const expectSoundOutline = (outline: Heading[], label: string) => {
  const rendered = renderOutline(outline);
  expect(outline.filter((heading) => heading.level === 1), `${label}: exactly one h1\n${rendered}`).toHaveLength(1);
  outline.forEach((heading, index) => {
    if (index === 0) return;
    const previous = outline[index - 1];
    expect(
      heading.level,
      `${label}: "${heading.text}" jumps from h${previous.level} to h${heading.level}\n${rendered}`,
    ).toBeLessThanOrEqual(previous.level + 1);
  });
};

const settledOutline = async (page: Page, label: string) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const outline = await collectOutline(page);
  expectSoundOutline(outline, label);
  return outline;
};

test("a table keeps the same outline on a phone as on a desktop", async ({ page }) => {
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/kursanci");
  const desktop = await settledOutline(page, "/kursanci at 1280px");
  await page.setViewportSize({ width: 390, height: 844 });
  const phone = await settledOutline(page, "/kursanci at 390px");
  expect(renderOutline(phone), "the card layout must not add or drop headings").toBe(renderOutline(desktop));
});

test("the relations tab keeps a sound outline on both tabs", async ({ page }) => {
  await signInAs(page, "student");
  await page.goto("/profil/powiazania");
  await settledOutline(page, "/profil/powiazania (default tab)");
  await page.getByRole("tab", { name: "Instruktor" }).click();
  expectSoundOutline(await collectOutline(page), "/profil/powiazania (instructor tab)");
  await page.getByRole("tab", { name: "Kursant" }).click();
  expectSoundOutline(await collectOutline(page), "/profil/powiazania (student tab)");
});

test("the consent gate has its title as the only h1", async ({ page }) => {
  // The seed's reconsent account accepted the previous privacy policy, so the
  // gate has a question for it; the saved sessions of the three demo roles owe
  // nothing and would be redirected straight past it.
  await page.context().clearCookies();
  await signInWithCredentials(page, {
    email: "reconsent@drively.com",
    password: demoStudent.password,
  });
  // Accepting the gate once makes the account current, so after a QA click on
  // "Akceptuję" this lands on the home page instead: the fixture is consumed
  // until the next `seed_demo_data`.
  await page.waitForURL((url) => url.pathname === "/zgody", { timeout: 15000 }).catch(() => {
    throw new Error(
      `reconsent@drively.com was not sent to /zgody (landed on ${page.url()}): the account owes no acceptance any more, reseed the demo data before rerunning`,
    );
  });
  const outline = await settledOutline(page, "/zgody");
  expect(outline[0]?.text, "the card title opens the outline").toContain("Zmieniliśmy");
});
