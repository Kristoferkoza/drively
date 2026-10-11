import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const EXPORT = "/szkoly/warszawa-autowera/kursanci/eksport";

// The seed's two recent closures, without the archive closed two years ago.
const recentRange = () => {
  const from = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000);
  return `od=${from.toISOString().slice(0, 10)}`;
};

test("the download is the filled action and the full list is outlined", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.goto(`${EXPORT}?${recentRange()}`);

  const download = page.getByRole("button", { name: "Pobierz komplet (ZIP)" });
  await expect(download).toBeEnabled();
  await expect(download).toHaveCSS("border-top-width", "0px");
  await expect(
    page.getByRole("button", { name: "Pokaż pełną listę" }),
  ).toHaveCSS("border-top-width", "1px");

  expectNoPageErrors(telemetry);
});

test("over the limit the download stays in place, disabled, with its reason", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  // The whole history: the seed closes more courses than one download takes.
  await page.goto(EXPORT);

  const download = page.getByRole("button", { name: "Pobierz komplet (ZIP)" });
  await expect(download).toBeDisabled();
  await expect(download).toHaveCSS("border-top-width", "0px");
  await expect(download).toHaveAccessibleDescription(
    /Zawęź zakres dat, żeby pobrać komplet/,
  );
  await expect(
    page.getByText("Zawęź zakres dat, żeby pobrać komplet"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pokaż pełną listę" }),
  ).toHaveCSS("border-top-width", "1px");

  expectNoPageErrors(telemetry);
});
