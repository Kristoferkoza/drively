import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, firstSchoolSlug, trackPageTelemetry } from "./helpers";

const STALE = "Ten wpis zmienił się, zanim zapisałeś swoje zmiany.";

// Two tabs of one manager. Both save what they loaded unchanged, so the demo
// data stays as it was; the first save alone moves the record past the second
// tab's read.
const openTwice = async (page: Page, path: (slug: string) => Promise<string>) => {
  await signInAs(page, "owner");
  const url = await path(await firstSchoolSlug(page, "owner"));
  await page.goto(url);
  const stale = await page.context().newPage();
  await stale.goto(url);
  return stale;
};

const firstOfferPage = (page: Page) => async (slug: string) => {
  await page.goto(`/szkoly/${slug}/finanse/cennik`);
  await page.getByRole("table").getByRole("link").first().click();
  await page.waitForURL(/\/finanse\/cennik\/[0-9a-f-]{36}$/);
  return page.url();
};

test.describe("the offer page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("a verification read before a colleague's save is refused", async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    const stale = await openTwice(page, firstOfferPage(page));
    const save = { name: "Zapisz weryfikację" };

    await page.getByRole("button", save).click();
    await expect(page.getByText("Zapisano weryfikację ceny.")).toBeVisible();
    await stale.getByRole("button", save).click();
    await expect(stale.getByText(STALE)).toBeVisible();

    expectNoPageErrors(telemetry);
  });

  test("a variant read before a colleague's save is refused", async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    const stale = await openTwice(page, firstOfferPage(page));

    for (const tab of [page, stale]) {
      await tab
        .locator('[data-slot="accordion-item"]')
        .first()
        .locator("button")
        .first()
        .click();
    }
    const save = { name: "Zapisz wariant" };
    await page.getByRole("button", save).first().click();
    await expect(page.getByText("Zapisano wariant kursu.")).toBeVisible();
    await stale.getByRole("button", save).first().click();
    await expect(stale.getByText(STALE)).toBeVisible();

    expectNoPageErrors(telemetry);
  });
});

test.describe("the fleet", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a vehicle window opened before a colleague's save is refused", async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    const stale = await openTwice(page, async (slug) => {
      await page.goto(`/szkoly/${slug}/pojazdy/serwis`);
      await page
        .getByRole("link", { name: "Zmień termin" })
        .first()
        .click();
      await page.waitForURL(/\/pojazdy\?pojazd=[0-9a-f-]{36}$/);
      return page.url();
    });
    const save = { name: "Zapisz zmiany" };

    await page.getByRole("dialog").getByRole("button", save).click();
    await expect(page.getByText("Pojazd został zaktualizowany.")).toBeVisible();
    await stale.getByRole("dialog").getByRole("button", save).click();
    await expect(stale.getByText(STALE)).toBeVisible();
    await expect(stale.getByRole("dialog")).toBeVisible();

    expectNoPageErrors(telemetry);
  });
});
