import { expect, test } from "@playwright/test";

import { signInWithCredentials } from "./helpers";

// AUDPO-14. A person whose join request was still waiting read "Brak kursów" on
// Moje kursy, as if they had never asked. The demo candidate has a pending request
// and no course. Saves nothing.
const candidate = {
  email: "candidate@drively.com",
  password: "StrongPass123!",
};

test("a candidate with a pending join request sees it on Moje kursy", async ({
  page,
}) => {
  await signInWithCredentials(page, candidate);
  await page.goto("/moje-kursy");

  await expect(page.getByText("Prośba o dołączenie")).toBeVisible();
  await expect(page.getByText("Brak kursów", { exact: true })).toHaveCount(0);
});
