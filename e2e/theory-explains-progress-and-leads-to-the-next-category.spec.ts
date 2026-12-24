import { expect, test } from "@playwright/test";

import {
  demoTheoryHeavy,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

// The progress card explains its two figures, and a finished category points
// to the next one instead of only back to the dashboard. Nothing is saved here.
test("the theory progress card explains accuracy and mastery", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInWithCredentials(page, demoTheoryHeavy);
  await page.goto("/teoria");

  await expect(
    page.getByText(
      "Odsetek rozwiązanych pytań, na które ostatnia odpowiedź jest dobra.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Mistrzostwo to dobra ostatnia odpowiedź na każde pytanie, a egzamin zdaje się od 68 z 74 pkt.",
    ),
  ).toBeVisible();
  await expect(page.getByText("Następny krok")).toHaveCount(0);
  expectNoPageErrors(telemetry);
});

test("at 390 px a finished category opens the next one", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await signInWithCredentials(page, demoTheoryHeavy);
  await page.goto("/teoria");
  // The seed leaves this persona some categories finished and some with mistakes.
  const finished = await page
    .locator('a[href^="/teoria/kategorie/"]')
    .filter({ hasText: "100%" })
    .first()
    .getAttribute("href");
  expect(finished, "no finished category; reseed the demo data").toBeTruthy();
  await page.goto(finished!);

  await expect(
    page.getByText("Świetnie, nie ma już pytań do zaliczenia."),
  ).toBeVisible();
  const next = page.getByRole("link", { name: /^Następna: / });
  await expect(next).toBeInViewport();
  const href = await next.getAttribute("href");
  expect(href).toMatch(/^\/teoria\/kategorie\/[a-z-]+\?licenseCategory=B$/);
  expect(href).not.toBe(finished);
  await next.click();
  // The next category loads its whole question queue on the server, which takes
  // longer than an assertion's default wait under parallel workers.
  await page.waitForURL((url) => url.pathname + url.search === href);
  await expect(
    page.getByRole("button", { name: "Sprawdź odpowiedź" }),
  ).toBeVisible();
  expectNoPageErrors(telemetry);
});
