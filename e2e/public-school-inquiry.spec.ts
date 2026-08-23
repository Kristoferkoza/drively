import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-MKT-01: a learner asks one school a question without enrolling, and the
// front desk answers it from the panel.
test("an inquiry sent from a public profile lands in the school queue", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");

  await expect(page.getByRole("heading", { name: "Zapytaj o kurs" })).toBeVisible();

  const name = `Ola ${Date.now()}`;
  await page.getByLabel("Imię").fill(name);
  await page.getByLabel("Telefon").fill("+48 601 202 303");
  await page.getByLabel("Wiadomość").fill("Kiedy startuje kurs wieczorowy?");
  await page.getByRole("button", { name: "Wyślij zapytanie" }).click();

  // Server Actions do not answer the client in this serving mode, so the effect
  // is verified in the panel rather than through the confirmation card.
  await page.waitForTimeout(1500);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/operacje/zapytania");

  await expect(
    page.getByRole("heading", { name: "Zapytania kursantów" }),
  ).toBeVisible();
  await expect(page.getByText(name)).toBeVisible();

  expectNoPageErrors(telemetry);
});

// QA-DESIGN-058: the dial-code button only tinted its background on focus, a
// contrast of about 1.2:1, while every other control on the form draws the
// shared `focus-ring`.
test("the dial-code button on the inquiry form draws the same focus ring as its sibling field", async ({
  page,
}) => {
  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");

  const dialButton = page.getByRole("button", { name: /^Kierunkowy kraju:/ });
  await dialButton.focus();
  const style = await dialButton.evaluate((node) => {
    const computed = window.getComputedStyle(node);
    return {
      outlineStyle: computed.outlineStyle,
      boxShadow: computed.boxShadow,
    };
  });

  expect(style.outlineStyle).toBe("none");
  expect(style.boxShadow).not.toBe("none");
});
