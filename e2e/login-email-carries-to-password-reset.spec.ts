import { expect, test, type Page } from "@playwright/test";

// The address typed on the sign-in page reaches the reset form through session
// storage, never the link: an address in a URL lands in the history and in logs.
// Nothing is submitted, so no reset mail and no throttle.
const EMAIL = "ktos@example.com";
const STORAGE_KEY = "drively:zapomnialem-hasla";

// React marks the nodes it has hydrated; before that no handler or effect has run.
async function waitForHydratedForm(page: Page, label: string) {
  await page.waitForFunction((name) => {
    const form = document.querySelector(`form[aria-label="${name}"]`);
    return (
      form !== null &&
      Object.keys(form).some((key) => key.startsWith("__reactFiber"))
    );
  }, label);
}

test("the sign-in address fills the password reset form, outside the URL", async ({
  page,
}) => {
  await page.goto("/logowanie");
  await waitForHydratedForm(page, "Formularz logowania");

  await page.getByLabel("Adres e-mail").fill(EMAIL);
  await page.getByRole("link", { name: "Nie pamiętasz hasła?" }).click();

  await expect(page).toHaveURL(/\/zapomnialem-hasla$/);
  await expect(page.getByLabel("Adres e-mail")).toHaveValue(EMAIL);
  expect(page.url()).not.toContain("ktos");
});

test("an address left behind is dropped once the sign-in page opens", async ({
  page,
}) => {
  // What a reset page that never opened (a link opened and abandoned) leaves.
  await page.goto("/logowanie");
  await page.evaluate(
    ([key, email]) => sessionStorage.setItem(key, email),
    [STORAGE_KEY, EMAIL],
  );
  await page.reload();

  await expect
    .poll(() =>
      page.evaluate((key) => sessionStorage.getItem(key), STORAGE_KEY),
    )
    .toBeNull();
});
