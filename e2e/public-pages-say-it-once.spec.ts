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

test("both guest exam buttons state the rules before the attempt is spent", async ({
  page,
}) => {
  await page.goto("/egzamin-teoretyczny");
  await expect(
    page.getByRole("link", { name: "Rozpocznij darmowy egzamin" }),
  ).toHaveCount(2);
  await expect(
    page.getByText(/32 pytania w 25 minut\. .*przerwany egzamin też zużywa/),
  ).toHaveCount(2);
});

test("the home page tells the journey once and says sign-up is free once", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Trzy kroki do prawa jazdy" }),
  ).toBeVisible();
  await expect(page.getByText("Twoja droga do prawa jazdy")).toHaveCount(0);
  await expect(page.getByText(/karty kredytowej/i)).toHaveCount(0);
  await expect(page.getByText("Rejestracja jest bezpłatna.")).toHaveCount(1);
});
