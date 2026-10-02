import { expect, test } from "@playwright/test";

/*
 * A password must never reach the address bar.
 *
 * The sign-in form submits through JavaScript, but a form with no `method`
 * attribute submits with GET whenever the client handler does not run, and the
 * browser does that by itself: JavaScript off, a bundle that failed to load, an
 * Enter pressed before hydration. Every field then travels in the query string.
 *
 * Measured on 2026-08-10, before the fix:
 *   /logowanie?email=ktos%40example.com&password=SekretneHaslo123
 *
 * A password in an address is a password in the browser history, in the log of
 * every proxy between here and the server, and in the `Referer` header of the
 * next request. `apps/web/tests/components/form-method.test.ts` guards the
 * attribute across the codebase; this guards the consequence in a real browser,
 * which is the part that actually matters.
 *
 * The client bundle is blocked on purpose: the page's inline scripts still reveal
 * the form streamed behind the loading boundary, but nothing hydrates, so the
 * browser submits natively, which is the case the fix is about. With JavaScript
 * off entirely the form never leaves that boundary.
 */
test.beforeEach(async ({ page }) => {
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
});

const CREDENTIALS = {
  email: "ktos@example.com",
  password: "SekretneHaslo123",
};

test("no credential reaches the URL when the client handler does not run", async ({
  page,
}) => {
  await page.goto("/logowanie", { waitUntil: "domcontentloaded" });

  await page.locator("input[type=email]").fill(CREDENTIALS.email);
  await page.locator("input[type=password]").fill(CREDENTIALS.password);
  await page.locator("button[type=submit]").click();
  await page.waitForLoadState("domcontentloaded").catch(() => {});

  const url = page.url();

  expect(url, "the password must not appear in the address").not.toContain(
    CREDENTIALS.password,
  );
  expect(url, "the address must carry no query string at all").not.toContain(
    "?",
  );
});

test("the sign-in form declares a POST submission", async ({ page }) => {
  await page.goto("/logowanie", { waitUntil: "domcontentloaded" });

  // Read from the served HTML rather than from the source: what protects the
  // password is the attribute the browser receives.
  const method = await page
    .locator('form[aria-label="Formularz logowania"]')
    .getAttribute("method");

  expect(method?.toLowerCase()).toBe("post");
});
