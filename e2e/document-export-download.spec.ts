import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  demoFreshOwner,
  fetchAsSignedIn,
  firstSchoolSlug,
  FRESH_SCHOOL_SLUG,
  signInWithCredentials,
} from "./helpers";

// Every document of the selection is printed before the archive is sent.
test.setTimeout(120_000);

test("the export screen downloads the selection it shows as one archive", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  // The last 120 days: the whole history holds more courses than one download.
  const from = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000);
  await page.goto(
    `/szkoly/${slug}/kursanci/eksport?od=${from.toISOString().slice(0, 10)}`,
  );

  // The ceiling is named before anyone clicks, not in an error afterwards.
  await expect(
    page.getByText("Jedno pobranie obejmuje najwyżej 10 kursów."),
  ).toBeVisible();

  const downloading = page.waitForEvent("download", { timeout: 90_000 });
  const answered = page.waitForResponse((response) =>
    response.url().includes("/kursanci/eksport/pobierz"),
  );
  await page.getByRole("button", { name: "Pobierz komplet (ZIP)" }).click();
  await expect(
    page.getByRole("button", {
      name: "Przygotowujemy archiwum, to może potrwać do minuty",
    }),
  ).toBeVisible();
  const download = await downloading;
  // Personal data in one file: no cache on the way may keep a copy.
  expect((await answered).headers()["cache-control"]).toBe("no-store");

  // The name the screen announces, with no learner's name in it.
  expect(download.suggestedFilename()).toMatch(/^dokumenty-[a-z0-9-]+\.zip$/);
  const archive = await readFile(await download.path());
  expect(archive.subarray(0, 4).toString("latin1")).toBe("PK\u0003\u0004");
  // A zip stores its entry names uncompressed, so they can be read off the bytes.
  const names = archive.toString("latin1");
  expect(names).toContain("spis.txt");
  expect(names).toMatch(
    /(\d{4}-\d{2}-\d{2}|w-toku)-[0-9a-f]{8}\/01-[a-z-]+\.pdf/,
  );
  await expect(page.getByText(/^Pobrano \d+ dokument/)).toBeVisible();
});

test("another school's owner downloads nothing from this school", async ({
  page,
  browser,
  baseURL,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  const context = await browser.newContext({ baseURL });
  const stranger = await context.newPage();
  await signInWithCredentials(stranger, demoFreshOwner);

  const foreign = await fetchAsSignedIn(
    stranger,
    `/szkoly/${slug}/kursanci/eksport/pobierz`,
  );
  expect([403, 404]).toContain(foreign.status);
  expect(foreign.contentType).not.toContain("zip");

  // The stranger's own school answers, so the refusal above is about scope.
  const own = await fetchAsSignedIn(
    stranger,
    `/szkoly/${FRESH_SCHOOL_SLUG}/kursanci/eksport/pobierz`,
  );
  expect(own.contentType).not.toContain("zip");
  expect(own.status).toBe(404);
  expect(own.text).toBe("W tym zakresie nie ma kursów do pobrania.");

  await context.close();
});
