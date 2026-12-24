import { expect, test } from "@playwright/test";

// Nothing here opens /egzamin-teoretyczny/start: entering it spends the day's free attempt.

test("the refund policy is linked from the public footer and from the terms", async ({
  page,
}) => {
  await page.goto("/");
  const legal = page.getByRole("navigation", {
    name: "Informacje prawne i kontakt",
  });
  await expect(
    legal.getByRole("link", { name: "Polityka zwrotów i rezygnacji" }),
  ).toHaveAttribute("href", "/polityka-zwrotow");

  await page.goto("/regulamin");
  await expect(
    page.locator('#reklamacje-i-odstapienie a[href="/polityka-zwrotow"]'),
  ).toBeVisible();
});

for (const path of ["/rejestracja", "/zapomnialem-hasla", "/sprawdz-email"]) {
  test(`${path} has one way back to sign in`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("textbox").first()).toBeVisible();
    await expect(page.locator('a[href^="/logowanie"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Powrót" })).toHaveCount(0);
  });
}

test("the guest exam states its rules before the attempt is spent", async ({
  page,
}) => {
  await page.goto("/egzamin-teoretyczny");
  await expect(
    page.getByRole("link", { name: "Rozpocznij darmowy egzamin" }),
  ).toHaveCount(1);
  await expect(
    page.getByText(/32 pytania w 25 minut\. .*przerwany egzamin też zużywa/),
  ).toHaveCount(1);
});

test("the home page follows one lesson from the kerb to the office", async ({
  page,
}) => {
  await page.goto("/");
  const scene = page.locator("#jazda");
  const showsAt = async (progress: number, text: string) => {
    await scene.evaluate((section, part) => {
      const scroller = section.closest("main");
      if (!scroller) return;
      const start =
        section.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      scroller.scrollTo({
        top: start + (section.clientHeight - scroller.clientHeight) * part,
        behavior: "instant",
      });
    }, progress);
    await expect(scene.getByText(text, { exact: true }).first()).toBeVisible();
  };

  await showsAt(0.02, "15:00");
  await showsAt(0.25, "15:02");
  await showsAt(0.6, "15:04");
  await showsAt(0.95, "15:05");
});

test("the home page question explains the answer it was given", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Tak", exact: true }).click();
  await expect(page.getByText("Źle, 0 punktów")).toBeVisible();
  await page.getByRole("button", { name: "Nie", exact: true }).click();
  await expect(page.getByText("Dobrze, 3 punkty")).toBeVisible();
  await expect(page.getByText(/Takie omijanie jest zabronione/)).toBeVisible();
});

test("without motion the whole lesson is on the page at once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scene = page.locator("#jazda");
  for (const time of ["15:02", "15:04", "15:05"]) {
    await expect(
      scene.locator("li:visible").getByText(time, { exact: true }).first(),
    ).toBeVisible();
  }
});
