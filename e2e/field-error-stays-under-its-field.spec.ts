import { expect, test, type Locator } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  PANEL_MUTATION_TIMEOUT,
  demoPaymentsStaff,
  demoTheoryHeavy,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

// Inside the form or card rather than on screen: moving focus to the field may scroll the page.
const topWithin = (target: Locator, container: string) =>
  target.evaluate(
    (element, selector) =>
      element.getBoundingClientRect().top -
      (element.closest(selector) as Element).getBoundingClientRect().top,
    container,
  );

const expectBelow = async (message: Locator, field: Locator) => {
  const messageBox = await message.boundingBox();
  const fieldBox = await field.boundingBox();
  expect(messageBox!.y).toBeGreaterThanOrEqual(fieldBox!.y + fieldBox!.height);
};

test("an empty course message is refused under the field without moving the send button", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "student");
  await page.goto("/moje-kursy");
  const thread = await page
    .getByRole("link", { name: "Skontaktuj się" })
    .first()
    .getAttribute("href");
  await page.goto(thread!);

  const field = page.getByRole("textbox", { name: "Treść wiadomości" });
  const send = page.getByRole("button", { name: "Wyślij" });
  await expect(field).toHaveValue("");
  const before = await topWithin(send, "form");

  await send.click();
  const text = "Wiadomość nie może być pusta.";
  // The server action decides, the same shared-backend round trip as a panel mutation.
  await expect(page.getByText(text, { exact: true })).toBeVisible({
    timeout: PANEL_MUTATION_TIMEOUT,
  });
  await expect(field).toBeFocused();
  await expect(field).toHaveAccessibleDescription(text);
  expect(await topWithin(send, "form")).toBe(before);
  await expectBelow(page.getByText(text, { exact: true }), field);

  // Typing answers the refusal; nothing is sent.
  await field.pressSequentially("a");
  await expect(page.getByText(text, { exact: true })).toBeHidden();
  await expect(field).not.toHaveAttribute("aria-invalid");
  expect(await topWithin(send, "form")).toBe(before);
  expectNoPageErrors(telemetry);
});

test("checking a theory question with no answer points at the answers without moving the button", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInWithCredentials(page, demoTheoryHeavy);
  await page.goto("/teoria/kategorie/znaki-i-sygnaly-drogowe");

  const check = page.getByRole("button", { name: "Sprawdź odpowiedź" });
  await expect(check).toBeVisible({ timeout: PANEL_MUTATION_TIMEOUT });
  const card = '[data-slot="card"]';
  const before = await topWithin(check, card);

  await check.click();
  const text = "Wybierz odpowiedź przed sprawdzeniem pytania.";
  const answers = page.locator("button[aria-pressed]");
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  await expect(answers.first()).toBeFocused();
  await expect(answers.first()).toHaveAccessibleDescription(text);
  expect(await topWithin(check, card)).toBe(before);
  await expectBelow(page.getByText(text, { exact: true }), answers.last());
  expectNoPageErrors(telemetry);
});

test("a refund without a type is refused under the type field without moving the save button", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInWithCredentials(page, demoPaymentsStaff);
  await page.goto("/platnosci/reklamacje");

  // The seed keeps one refund request in review with no refund yet; only such a card offers one.
  const toggle = page
    .getByRole("checkbox", {
      name: "Utwórz zwrot po zaakceptowaniu reklamacji",
    })
    .first();
  const form = page.locator("form").filter({ has: toggle });
  await toggle.check();
  const save = form.getByRole("button", {
    name: "Zapisz decyzję i utwórz zwrot",
  });
  const type = form.getByRole("combobox", { name: "Typ zwrotu" });
  const before = await topWithin(save, "form");

  await save.click();
  const text = "Wybierz typ zwrotu.";
  await expect(form.getByText(text, { exact: true })).toBeVisible();
  await expect(type).toBeFocused();
  await expect(type).toHaveAccessibleDescription(text);
  expect(await topWithin(save, "form")).toBe(before);
  await expectBelow(form.getByText(text, { exact: true }), type);

  // The amount refusal names the range, and stays one line long so the button holds still too.
  const amount = form.getByRole("textbox", { name: "Kwota zwrotu" });
  await amount.fill("999999");
  await save.click();
  await expect(amount).toBeFocused();
  await expect(amount).toHaveAccessibleDescription(
    /^Podaj kwotę od 1\szł do .+\szł\.$/,
  );
  expect(await topWithin(save, "form")).toBe(before);
  expectNoPageErrors(telemetry);
});

for (const [segment, button, fieldId, text] of [
  [
    "urlopy",
    "Dodaj urlop",
    "vacation-date-range",
    "Wybierz pierwszy i ostatni dzień urlopu.",
  ],
  [
    "dodatkowa-dostepnosc",
    "Dodaj dodatkowy termin",
    "extra-availability-date",
    "Wybierz dzień dodatkowego terminu.",
  ],
] as const) {
  test(`${segment}: a missing date is refused under the date field without moving the add button`, async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAs(page, "owner");
    await page.goto(`/szkoly/warszawa-autowera/szkola/${segment}`);

    const add = page.getByRole("button", { name: button, exact: true });
    const field = page.locator(`#${fieldId}`);
    await expect(add).toBeVisible({ timeout: PANEL_MUTATION_TIMEOUT });
    const before = await topWithin(add, "form");

    await add.click();
    await expect(page.getByText(text, { exact: true })).toBeVisible();
    // The day field is a group of date segments, so focus lands inside it, not on it.
    await expect
      .poll(() =>
        field.evaluate((element) => element.contains(document.activeElement)),
      )
      .toBe(true);
    await expect(field).toHaveAccessibleDescription(text);
    expect(await topWithin(add, "form")).toBe(before);
    await expectBelow(page.getByText(text, { exact: true }), field);
    expectNoPageErrors(telemetry);
  });
}
