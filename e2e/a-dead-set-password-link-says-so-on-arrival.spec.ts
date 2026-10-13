import { expect, test } from "@playwright/test";

// A dead link used to show the form and refuse only after the reader typed a
// new password twice. The page now asks the backend first. The valid half (a
// check does not spend the link) is the backend's test: e2e has no real token.
// A fresh uid per run keeps the per-account limit from carrying across runs.
const deadLink = () => `x${Date.now().toString(36)}/zly-token`;

test("a dead reset link offers a new one instead of a form", async ({
  page,
}) => {
  await page.goto(`/reset-hasla/${deadLink()}`);

  await expect(
    page.getByText("Link resetowania hasła jest nieprawidłowy albo wygasł."),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Poproś o nowy link" }),
  ).toBeVisible();
  await expect(page.getByLabel("Nowe hasło", { exact: true })).toHaveCount(0);
});

test("a dead invitation link says so before the learner types a password", async ({
  page,
}) => {
  await page.goto(`/zaproszenie/${deadLink()}`);

  await expect(
    page.getByText(/Link zaproszenia jest nieprawidłowy albo wygasł/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Przejdź do logowania" }),
  ).toBeVisible();
  await expect(page.getByLabel("Nowe hasło", { exact: true })).toHaveCount(0);
});
