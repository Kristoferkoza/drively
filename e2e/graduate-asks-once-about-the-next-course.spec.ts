import { expect, test } from "@playwright/test";

import {
  demoPassed,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

// A graduate's course block names what comes next before it asks for a review,
// with one question about the next course. Nothing is sent or saved here.
test("at 390 px the graduate's course block asks once about the next course", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await signInWithCredentials(page, demoPassed);
  await page.goto("/strona-glowna");

  const nextStep = page.getByText("Co dalej w tej szkole");
  await expect(nextStep).toBeVisible();
  await expect(page.getByText(/^Szkoła prowadzi też: /)).toBeVisible();
  await expect(page.getByRole("link", { name: "Zapytaj szkołę" })).toHaveCount(
    0,
  );

  const ask = page.getByRole("link", { name: "Zapytaj o kolejny kurs" });
  await expect(ask).toHaveCount(1);
  await expect(ask).toHaveAttribute(
    "href",
    /^\/moje-kursy\/[0-9a-f-]{36}\/wiadomosci\?wiadomosc=/,
  );
  const askBox = await ask.boundingBox();
  expect(askBox?.height ?? 0).toBeGreaterThanOrEqual(44);

  const review = page
    .getByText("Jak oceniasz kurs?")
    .or(page.getByText("Twoja opinia o kursie"));
  const nextStepBox = await nextStep.boundingBox();
  const reviewBox = await review.boundingBox();
  expect(nextStepBox?.y ?? Infinity).toBeLessThan(reviewBox?.y ?? 0);
  expectNoPageErrors(telemetry);
});
