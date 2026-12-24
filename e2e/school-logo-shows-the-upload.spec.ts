import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * Every school logo rendered as initials: Radix's AvatarImage judged the image
 * by a `src` it was never given (`asChild` around next/image) and reported it
 * failed. The settings preview showed "A" beside the uploaded mark.
 */
test("the media preview shows the uploaded school logo, not its initials", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/szkola/zdjecia");

  const logo = page.getByRole("img", { name: "Logo szkoły AUTOWERA" }).first();
  await expect(logo).toBeVisible();
  await expect
    .poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);

  expectNoPageErrors(telemetry);
});
