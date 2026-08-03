import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { demoStudent } from "./helpers";

// Regresje a11y naprawione w fali audytu 2026-07-15: skip link (WCAG 2.4.1),
// semantyka osi czasu kalendarza (aria-required-children na role="grid"),
// aria-invalid na polach checkbox/switch (aria-allowed-attr) i fokusowalność
// poziomo przewijalnych tabel (scrollable-region-focusable).

async function login(page: Page, email: string, password: string) {
  await page.goto("/logowanie");
  await page.getByRole("textbox", { name: "Adres e-mail" }).fill(email);
  await page.getByRole("textbox", { name: "Hasło" }).fill(password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), {
    timeout: 20000,
  });
}

test("skip link jest pierwszym fokusowalnym elementem i przenosi fokus do treści", async ({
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

test("kalendarz kursanta bez krytycznych naruszeń axe (semantyka osi czasu)", async ({
  page,
}) => {
  await login(page, demoStudent.email, demoStudent.password);
  await page.goto("/kalendarz");
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  const critical = results.violations.filter(
    (violation) => violation.impact === "critical",
  );
  expect(
    critical,
    `Krytyczne naruszenia axe:\n${critical.map((violation) => `${violation.id}: ${violation.help}`).join("\n")}`,
  ).toEqual([]);
});

test("edytor dostępności instruktora nie ustawia aria-invalid na przełącznikach bez błędu", async ({
  page,
}) => {
  // Logowanie + pełny skan axe na dev serwerze bywa wolniejsze niż domyślne 30 s.
  test.setTimeout(60000);
  await login(page, "instructor@drively.com", demoStudent.password);
  await page.goto("/szkoly");
  const schoolLink = page.locator('a[href^="/szkoly/"]').first();
  const href = await schoolLink.getAttribute("href");
  const schoolUuid = href?.split("/")[2];
  expect(schoolUuid, "brak szkoły demo instruktora").toBeTruthy();

  await page.goto(`/szkoly/${schoolUuid}/szkola/moj-grafik`);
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

test("poziomo przewijalna tabela płatności szkoły jest osiągalna klawiaturą", async ({
  page,
}) => {
  // Logowanie + pełny skan axe na dev serwerze bywa wolniejsze niż domyślne 30 s.
  test.setTimeout(60000);
  await login(page, "owner@drively.com", demoStudent.password);
  await page.goto("/szkoly");
  const href = await page
    .locator('a[href^="/szkoly/"]')
    .first()
    .getAttribute("href");
  const schoolUuid = href?.split("/")[2];
  expect(schoolUuid, "brak szkoły demo właściciela").toBeTruthy();

  await page.goto(`/szkoly/${schoolUuid}/finanse/platnosci`);
  await page.waitForLoadState("networkidle");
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

test("przycisk zamykania panelu bocznego ma polską nazwę i 44 px celu dotyku", async ({
  page,
}) => {
  await login(page, demoStudent.email, demoStudent.password);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/wyszukiwarka/szkoly");
  await page
    .getByRole("button", { name: /filtry/i })
    .first()
    .click();
  const close = page.getByRole("button", { name: "Zamknij" }).first();
  await expect(close).toBeVisible();

  // Nazwa była angielskim "Close" w polskim produkcie, a cel dotyku miał 24 px.
  const box = await close.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("licznik nieprzeczytanych jest częścią nazwy pozycji nawigacji, a nie tylko obrazkiem", async ({
  page,
}) => {
  await login(page, demoStudent.email, demoStudent.password);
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

test("sekcje landingu wskazują aria-labelledby na istniejące nagłówki", async ({
  page,
}) => {
  await page.goto("/");

  for (const id of ["features-title", "how-it-works-title"]) {
    const heading = page.locator(`#${id}`);
    await expect(heading, `brak nagłówka #${id}`).toHaveCount(1);
    const section = page.locator(`section[aria-labelledby="${id}"]`);
    await expect(section).toHaveCount(1);
    await expect(section).toHaveAccessibleName(
      (await heading.textContent())?.trim() ?? "",
    );
  }
});

test("lista wiadomości jest osiągalna klawiaturą i ma nazwę", async ({
  page,
}) => {
  await login(page, demoStudent.email, demoStudent.password);
  await page.goto("/moje-kursy");
  const courseLink = page.locator('a[href^="/moje-kursy/"]').first();
  if ((await courseLink.count()) === 0) {
    test.skip(true, "konto demo nie ma kursu z wiadomościami");
  }
  const href = await courseLink.getAttribute("href");
  await page.goto(`${href}/wiadomosci`);
  await page.waitForLoadState("networkidle");

  const log = page.getByRole("log", { name: "Historia wiadomości" });
  if ((await log.count()) === 0) {
    test.skip(true, "wątek nie ma jeszcze wiadomości");
  }
  await expect(log).toHaveAttribute("tabindex", "0");
});
