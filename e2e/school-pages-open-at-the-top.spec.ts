import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const HUB = "/szkoly/warszawa-autowera";

// The panel scrolls its own column, which kept the hub's offset, so a tile
// low on the hub opened its page with the title and tabs above the screen.
test("a tile low on the school hub opens its page at the title", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");

  for (const [segment, title] of [
    ["analityka", "Analityka i raporty"],
    ["opinie", "Opinie i jakość"],
  ]) {
    await page.goto(HUB);
    const tile = page.locator(`#main-content a[href="${HUB}/${segment}"]`);
    await tile.evaluate((element) => element.scrollIntoView({ block: "end" }));
    await tile.click();

    await expect(page).toHaveURL(new RegExp(`/${segment}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeInViewport();
  }

  await expect(page.getByRole("link", { name: "Zdawalność" })).toBeInViewport();
  expectNoPageErrors(telemetry);
});

test("a rating bar names its filter above the chart without moving", async ({
  page,
}) => {
  await signInAs(page, "owner");
  await page.goto(`${HUB}/opinie`);

  const bar = page.getByRole("button", { name: /^5 ★/ });
  const before = await bar.boundingBox();
  await bar.click();

  await expect(page).toHaveURL(/ocena=5/);
  await expect(page.getByText("Lista opinii: tylko ocena")).toBeVisible();
  expect((await bar.boundingBox())!.y).toBe(before!.y);

  await page.getByRole("button", { name: "Pokaż wszystkie" }).click();
  await expect(page).not.toHaveURL(/ocena=/);
  await expect(bar).toHaveAttribute("aria-pressed", "false");
});
