import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-AN-05: the analytics page used to say "reports are coming". It now answers
// four questions, with the numbers readable as text next to every chart.
test("the analytics page shows real numbers, not a placeholder", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/analityka");

  await expect(page.getByText("Raporty są w przygotowaniu")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Nowe zapisy w miesiącach" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Zrealizowane jazdy w miesiącach" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Gdzie stoją kursanci" }),
  ).toBeVisible();
  await expect(page.getByText("Aktywni kursanci")).toBeVisible();

  // The API sends "2026-05"; the page names the month.
  await expect(
    page
      .getByRole("table", { name: "Nowe zapisy w miesiącach" })
      .getByRole("cell", { name: /^\p{Lu}\p{Ll}+ \d{4}$/u }),
  ).toHaveCount(12);
  await expect(page.getByText(/^\d{4}-\d{2}$/)).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

test("the answer tiles lead the page and open the report behind each number", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/analityka");

  for (const label of [
    "Niedobór godzin",
    "Wpisy po terminie",
    "Należności po terminie",
  ]) {
    await expect(page.getByRole("link", { name: label })).toBeInViewport();
  }

  const chartsTop = await page
    .getByRole("heading", { name: "Gdzie stoją kursanci" })
    .boundingBox();
  const reportsTop = await page
    .getByRole("heading", { name: "Czas obsługi" })
    .boundingBox();
  expect(chartsTop!.y).toBeLessThan(reportsTop!.y);

  await page.getByRole("link", { name: "Należności po terminie" }).click();

  await expect(page).toHaveURL(/#naleznosci$/);
  await expect(
    page.getByRole("heading", { name: "Należności według wieku" }),
  ).toBeInViewport();

  expectNoPageErrors(telemetry);
});
