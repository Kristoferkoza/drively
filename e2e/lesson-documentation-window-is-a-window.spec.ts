import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// FORM-02. The window was a page's worth of content in a modal: six sections,
// two forms, three print buttons and three refresh buttons. The history, the
// corrections and the printout moved to an address of their own, and what is
// left is what somebody opens from the list and closes again.
const DESKTOP = { width: 1440, height: 900 };

test("the documentation window fits a desktop screen without scrolling", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/do-uzupelnienia`);
  await page.getByRole("button", { name: "Dokumentacja" }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("transform", "none");
  // The window reads the documentation on every open, so the box is only its
  // real size once the record is in it.
  await expect(dialog.getByText("Wpis oficjalny")).toBeVisible();

  const scrolls = await dialog.evaluate(
    (element) => element.scrollHeight > element.clientHeight + 1,
  );
  expect(scrolls).toBe(false);

  // What the window keeps, and what it now only points at.
  await expect(
    dialog.getByRole("link", { name: "Historia, korekty i wydruk" }),
  ).toBeVisible();
  await expect(dialog.getByText("Historia zmian")).toHaveCount(0);
  await expect(dialog.getByText("Korekty wpisu oficjalnego")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Drukuj" })).toHaveCount(0);
});

test("closing the window abandons the edit it was left in", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/do-uzupelnienia`);
  await page.getByRole("button", { name: "Dokumentacja" }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  const edit = dialog.getByRole("button", { name: "Edytuj" });
  await edit.click();
  await expect(
    dialog.getByRole("button", { name: "Zapisz dokumentację" }),
  ).toBeVisible();

  // Escape and „Anuluj" used to leave the window in two different states; a
  // draft the server never had came back on the next open (UX-20260917-01).
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Dokumentacja" }).first().click();
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Zapisz dokumentację" }),
  ).toHaveCount(0);
  await expect(edit).toBeVisible();
});

test("the documentation page carries what the window gave up", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/do-uzupelnienia`);
  await page.getByRole("button", { name: "Dokumentacja" }).first().click();

  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("link", { name: "Historia, korekty i wydruk" })
    .click();
  // The link carries the list it came from as `?powrot=`.
  await page.waitForURL(/\/dokumentacja(\?|$)/);

  await expect(
    page.getByRole("heading", { name: "Dokumentacja jazdy" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Historia zmian" }),
  ).toBeVisible();
  await expect(page.getByText("Korekty", { exact: false })).not.toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Otwórz widok wydruku" }),
  ).toBeVisible();
});
