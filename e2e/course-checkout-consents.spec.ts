import { expect, test } from "@playwright/test";

import { demoStudent, trackPageTelemetry } from "./helpers";

// L26-OPER-02: the course checkout asked buyers to accept "warunki uczestnictwa
// w kursie" while the route behind that link returned 404. A mandatory consent
// on the only path a commission flows through pointed at a document nobody
// could read, and no test noticed because the href was a string literal.
//
// So this spec does the one thing that would have caught it: it walks a buyer
// to the consents and opens every document named there. It asserts the status
// as well as the click, because a route that renders a not-found page still
// navigates.
test("zgody w checkoucie kursu prowadzą do dokumentów, które da się otworzyć", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.getByRole("textbox", { name: "Adres e-mail" }).fill(demoStudent.email);
  await page.getByRole("textbox", { name: "Hasło" }).fill(demoStudent.password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL(/strona-glowna/, { timeout: 20000 });

  // The offer uuid is read from the public profile rather than hardcoded: a
  // seed rerun changes the uuid, and a spec pinned to one would fail for a
  // reason that has nothing to do with consents.
  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL(/\/kursy\/[0-9a-f-]{36}/, { timeout: 20000 });

  const courseUuid = page.url().match(/\/kursy\/([0-9a-f-]{36})/)?.[1];
  expect(courseUuid, "nie udało się odczytać uuid oferty z adresu").toBeTruthy();

  const checkoutUrl = `/wyszukiwarka/kursy/${courseUuid}/platnosc`;
  await page.goto(checkoutUrl);

  // Scoped by the design system's own card slot rather than by nesting depth,
  // so a layout change does not silently widen this to the whole page.
  const consents = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Warunki zapisu" });
  await expect(consents).toBeVisible({ timeout: 20000 });

  const links = consents.getByRole("link");
  const hrefs = await links.evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLAnchorElement).getAttribute("href") ?? ""),
  );

  // A consents card with no links at all is the same defect wearing a different
  // hat: a document named in plain text is a document nobody can open.
  expect(hrefs.length, "zgody checkoutu nie linkują do żadnego dokumentu").toBeGreaterThan(0);

  for (const href of hrefs) {
    expect(href, "zgoda linkuje do pustego adresu").toMatch(/^\//);

    const response = await page.request.get(href);
    expect(response.status(), `${href} nie zwraca 200`).toBe(200);
  }

  // And the anchors really navigate, not just carry a plausible href.
  for (let index = 0; index < hrefs.length; index += 1) {
    await page.goto(checkoutUrl);
    await links.nth(index).click();
    await page.waitForURL(`**${hrefs[index]}`, { timeout: 20000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("401") && !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
