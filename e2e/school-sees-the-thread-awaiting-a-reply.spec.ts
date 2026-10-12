import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The demo thread ends with the learner's question and both sides have read
// it, so it awaits a reply with nothing unread. Sends nothing, so the seed stays.
test("the thread whose last word is the learner's awaits a reply and the school signs its messages", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/wiadomosci`);

  const waiting = page
    .getByRole("link")
    .filter({ hasText: "Czeka na odpowiedź" })
    .first();
  await expect(waiting).toBeVisible();
  await waiting.click();
  await page.waitForURL(/\/wiadomosci\/[0-9a-f-]{36}/);

  const log = page.getByRole("log", { name: "Historia wiadomości" });
  await expect(log.getByText("Szkoła", { exact: true }).first()).toBeVisible();

  await page.goto(`/szkoly/${slug}/wiadomosci`);
  await expect(
    page.getByRole("link").filter({ hasText: "Czeka na odpowiedź" }).first(),
  ).toBeVisible();
});
