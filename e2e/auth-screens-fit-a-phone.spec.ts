import { expect, test } from "@playwright/test";

import { hasHorizontalOverflow } from "./helpers";

// The auth layout pinned its footer to the bottom of a phone, about 155 px, so the
// main button sat under it. Below lg the page scrolls now and the footer follows
// the form. Nothing is submitted: the resend throttle is five a minute.
test.use({ viewport: { width: 390, height: 844 } });

test("the login button and the sign-up link are in view on a phone", async ({
  page,
}) => {
  await page.goto("/logowanie");

  await expect(
    page.getByRole("button", { name: "Zaloguj się", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await expect(
    page.getByRole("link", { name: "Zarejestruj się" }),
  ).toBeInViewport({
    ratio: 1,
  });
  expect(await hasHorizontalOverflow(page)).toBe(false);
});

test("the first registration step keeps its next button in view on a phone", async ({
  page,
}) => {
  await page.goto("/rejestracja");

  await expect(page.getByRole("button", { name: "Dalej" })).toBeInViewport({
    ratio: 1,
  });
});

test("every footer link stays reachable below the form on a phone", async ({
  page,
}) => {
  await page.goto("/logowanie");

  const footer = page.getByRole("navigation", { name: "Nawigacja stopki" });
  await footer.scrollIntoViewIfNeeded();
  for (const name of ["Regulamin", "Polityka prywatności", "Usunięcie konta"]) {
    await expect(footer.getByRole("link", { name })).toBeVisible();
  }
  await expect(
    footer.getByRole("button", { name: "Zgłoś problem" }),
  ).toBeVisible();
});

test("the check-email page asks for an address when it has none", async ({
  page,
}) => {
  await page.goto("/sprawdz-email");
  await expect(
    page.getByText(/^Podaj adres e-mail użyty przy rejestracji/),
  ).toBeVisible();
  await expect(page.getByText(/Wysłaliśmy/)).toHaveCount(0);
  await expect(page.getByLabel("Adres e-mail")).toHaveValue("");

  // Text that is not an address is not repeated as one we sent a link to.
  await page.goto("/sprawdz-email?email=Zadzwo%C5%84%20pod%20123");
  await expect(page.getByText(/Wysłaliśmy/)).toHaveCount(0);

  await page.goto("/sprawdz-email?email=jan%40example.com");
  await expect(
    page.getByText(/Wysłaliśmy link potwierdzający na adres jan@example\.com/),
  ).toBeVisible();
  await expect(page.getByLabel("Adres e-mail")).toHaveValue("jan@example.com");
});
