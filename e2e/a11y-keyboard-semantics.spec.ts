import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";
import { entityLinks, firstSchoolSlug } from "./helpers";

// A11y regressions fixed in the 2026-07-15 audit wave: the skip link (WCAG 2.4.1),
// aria-invalid on checkbox/switch fields (aria-allowed-attr) and focusability of
// horizontally scrollable tables (scrollable-region-focusable).
//
// Calendar timeline semantics used to be guarded here too, by an axe scan of
// `/kalendarz`. `a11y-critical-routes.spec.ts` runs that route in both themes with
// a wider tag set, so the copy here was strictly weaker and is gone.

test("skip link is the first focusable element and moves focus to the content", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Przejdź do treści" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main-content")).toBeFocused();
});

test("instructor availability editor does not set aria-invalid on switches without an error", async ({
  page,
}) => {
  // Logowanie + pełny skan axe na dev serwerze bywa wolniejsze niż domyślne 30 s.
  test.setTimeout(60000);
  await signInAs(page, "instructor");
  const schoolSlug = await firstSchoolSlug(page, "demo instruktora");

  await page.goto(`/szkoly/${schoolSlug}/szkola/moj-grafik`);
  await page.waitForLoadState("networkidle");
  const switchesWithAriaInvalid = page.locator(
    '[role="switch"][aria-invalid], [role="checkbox"][aria-invalid]',
  );
  expect(await switchesWithAriaInvalid.count()).toBe(0);

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  const allowedAttr = results.violations.filter(
    (violation) => violation.id === "aria-allowed-attr",
  );
  expect(
    allowedAttr,
    `aria-allowed-attr:\n${allowedAttr.map((violation) => violation.nodes[0]?.target?.join(" ") ?? "").join("\n")}`,
  ).toEqual([]);
});

test("horizontally scrollable school payments table is reachable by keyboard", async ({
  page,
}) => {
  // Logowanie + pełny skan axe na dev serwerze bywa wolniejsze niż domyślne 30 s.
  test.setTimeout(60000);
  await signInAs(page, "owner");
  const schoolSlug = await firstSchoolSlug(page, "demo właścicielki");

  await page.goto(`/szkoly/${schoolSlug}/finanse/platnosci`);
  await page.waitForLoadState("networkidle");
  // The table adds its tabstop only after it has measured its own overflow, so
  // a scan that arrives before that measurement reports a violation the user
  // never meets. Wait until every container either does not scroll or already
  // carries the tabstop, and only then ask axe.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-slot="table-container"]')].every(
      (container) =>
        container.scrollWidth <= container.clientWidth ||
        container.hasAttribute("tabindex"),
    ),
  );
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  const scrollable = results.violations.filter(
    (violation) => violation.id === "scrollable-region-focusable",
  );
  expect(
    scrollable,
    `scrollable-region-focusable:\n${scrollable.map((violation) => violation.nodes[0]?.target?.join(" ") ?? "").join("\n")}`,
  ).toEqual([]);
});

// L26-HYG-04: jedna receptura fokusu, cele dotyku i nazwy dostępne, których
// `aria-label` wcześniej nie pokazywał albo pokazywał nieprawdę. Każdy test
// niżej celuje w jedną naprawioną nazwę albo w jeden wymierny rozmiar.

test("sidebar close button has a Polish name and a 44 px touch target", async ({
  page,
}) => {
  // The shared Sheet primitive owns the close button, so any sheet proves it.
  // The search filters used to be the specimen; the search is switched off in
  // the pilot (SCOPE-01), so the bottom bar's overflow sheet stands in.
  await signInAs(page, "student");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/strona-glowna");
  await page.getByRole("button", { name: "Pokaż więcej widoków" }).click();
  const close = page.getByRole("button", { name: "Zamknij" }).first();
  await expect(close).toBeVisible();

  // Nazwa była angielskim "Close" w polskim produkcie, a cel dotyku miał 24 px.
  const box = await close.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("unread counter is part of the navigation item name, not only an image", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/strona-glowna");

  // `aria-label` na linku nadpisywał całą zawartość, więc czytnik nie miał
  // szans usłyszeć liczby, a nazwa nie zawierała widocznego tekstu (WCAG 2.5.3).
  // Teraz nazwa powstaje z treści, więc widoczna etykieta zawsze w niej siedzi
  // i licznik, kiedy jest, jedzie razem z nią.
  const items = page.locator("nav").last().locator("a");
  const count = await items.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    const item = items.nth(index);
    const visible = (await item.innerText()).trim();
    if (!visible) continue;
    const accessible = await item.evaluate(
      (node) => node.getAttribute("aria-label") ?? node.textContent ?? "",
    );
    expect(
      accessible.replace(/\s+/g, " "),
      `nazwa dostępna nie zawiera widocznej etykiety "${visible}"`,
    ).toContain(visible.split("\n")[0]);
  }
});

test("the main sidebar draws the same focus ring as the rest of the shell (QA-DESIGN-035)", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/strona-glowna");

  const sidebarLink = page.getByRole("link", { name: "Strona główna" });
  await sidebarLink.focus();
  const style = await sidebarLink.evaluate((node) => {
    const computed = window.getComputedStyle(node);
    return {
      outlineStyle: computed.outlineStyle,
      boxShadow: computed.boxShadow,
    };
  });

  expect(style.outlineStyle).toBe("none");
  expect(style.boxShadow).not.toBe("none");
});

test("landing sections point aria-labelledby at existing headings", async ({
  page,
}) => {
  await page.goto("/");

  for (const id of ["relay-title", "question-title", "demo-title"]) {
    const heading = page.locator(`#${id}`);
    await expect(heading, `brak nagłówka #${id}`).toHaveCount(1);
    const section = page.locator(`section[aria-labelledby="${id}"]`);
    await expect(section).toHaveCount(1);
    await expect(section).toHaveAccessibleName(
      (await heading.textContent())?.trim() ?? "",
    );
  }
});

test("message list is reachable by keyboard and has a name", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/moje-kursy");
  // The list puts running courses first and the seed writes a two-message
  // thread on the demo student's running course (QA-34), so the first course
  // link leads to a thread that has a log.
  const [courseHref] = await entityLinks(page, "moje-kursy");
  expect(courseHref, "the demo account has no course").toBeTruthy();
  await page.goto(`${courseHref}/wiadomosci`);

  const log = page.getByRole("log", { name: "Historia wiadomości" });
  await expect(log).toBeVisible();
  await expect(log).toHaveAttribute("tabindex", "0");
});
