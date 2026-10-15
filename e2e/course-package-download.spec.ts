import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  demoFreshOwner,
  expandCourseCompletion,
  fetchAsSignedIn,
  entityLinks,
  firstSchoolSlug,
  FRESH_SCHOOL_SLUG,
  signInWithCredentials,
} from "./helpers";

// The course card downloads the finished documents as one zip, each
// PDF rendered from the panel's own print page. Rendering takes seconds.
test.setTimeout(90_000);

async function firstCoursePath(page: Page) {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/kursanci`);
  const [coursePath] = await entityLinks(page, "kursanci");
  expect(coursePath, "a course in the demo roster").toBeTruthy();
  return coursePath!;
}

test("the office downloads a course's documents as one archive", async ({
  page,
}) => {
  // The package card sits on the course's formalities tab.
  await page.goto(`${await firstCoursePath(page)}/formalnosci`);
  await expandCourseCompletion(page);

  const downloading = page.waitForEvent("download", { timeout: 60_000 });
  await page.getByRole("button", { name: "Pobierz komplet (ZIP)" }).click();
  await expect(
    page.getByRole("button", { name: "Przygotowujemy komplet…" }),
  ).toBeVisible();
  const download = await downloading;

  expect(download.suggestedFilename()).toMatch(
    /^komplet-(\d{4}-\d{2}-\d{2}|w-toku)-[0-9a-f]{8}\.zip$/,
  );
  const archive = await readFile(await download.path());
  expect(archive.subarray(0, 4).toString("latin1")).toBe("PK\u0003\u0004");

  // A zip stores its entry names uncompressed, so they can be read off the bytes.
  const names = archive.toString("latin1");
  expect(names).toContain("/spis.txt");
  expect(names).toMatch(/\/01-[a-z-]+\.pdf/);
});

test("another school's owner gets no archive of this course", async ({
  page,
  browser,
  baseURL,
}) => {
  const coursePath = await firstCoursePath(page);
  const courseUuid = coursePath.split("/").pop();

  const context = await browser.newContext({ baseURL });
  const stranger = await context.newPage();
  await signInWithCredentials(stranger, demoFreshOwner);

  // Through the course's own school, and through the stranger's school.
  for (const path of [
    `${coursePath}/komplet`,
    `/szkoly/${FRESH_SCHOOL_SLUG}/kursanci/${courseUuid}/komplet`,
  ]) {
    const response = await fetchAsSignedIn(stranger, path);
    expect(response.status, path).toBe(404);
    expect(response.contentType, path).not.toContain("zip");
  }

  await context.close();
});
