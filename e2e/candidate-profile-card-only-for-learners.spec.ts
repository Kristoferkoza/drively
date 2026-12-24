import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const CARD_TITLE = "Profil kandydata na kierowcę";

// PKK instructions mean nothing to an owner with no course of their own.
for (const [role, shown] of [
  ["owner", false],
  ["student", true],
] as const) {
  test(`${role}: the personal data tab ${shown ? "shows" : "omits"} the candidate profile card`, async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAs(page, role);

    await page.goto("/profil/dane");

    await expect(page.getByRole("button", { name: "Edytuj" })).toBeVisible();
    await expect(page.getByText(CARD_TITLE, { exact: true })).toHaveCount(
      shown ? 1 : 0,
    );
    expectNoPageErrors(telemetry);
  });
}
