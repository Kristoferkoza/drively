import type { Page } from "@playwright/test";

import { signInAs } from "../auth-state";
import type { SeedIds } from "./plan";

/**
 * The identifiers the dynamic routes need, read off the running product.
 *
 * Scraped from the panel rather than pinned as constants: a uuid written into a
 * spec turns a reseed into a red suite, and this audit is supposed to fail on
 * broken pages, not on fresh data.
 */

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/**
 * A well-formed uuid that matches nothing.
 *
 * Used where the panel links to a record from nowhere a crawler can reach, so
 * the audit asks what the address does with a record that is not there. A page
 * answering "nie znaleziono" is healthy; one that throws is exactly what this
 * audit exists to find. `resolveSeedIds` reports every address left on it.
 */
export const PLACEHOLDER_UUID = "00000000-0000-4000-8000-000000000000";

async function hrefs(page: Page, url: string): Promise<string[]> {
  await page.goto(url);
  return page
    .locator("a[href]")
    .evaluateAll((anchors) =>
      anchors.map((anchor) => anchor.getAttribute("href") ?? ""),
    );
}

async function uuidAfter(
  page: Page,
  url: string,
  segment: string,
): Promise<string | null> {
  const pattern = new RegExp(`/${segment}/(${UUID})`);
  for (const href of await hrefs(page, url)) {
    const match = href.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/**
 * The course and the exam of one link, which is the only place they agree.
 *
 * The sheet lives under the course that owns the exam, so a pair taken from two
 * lists points at a record that is not there and the page answers "nie
 * znaleziono" instead of the document.
 */
async function examPairOn(
  page: Page,
  url: string,
): Promise<RegExpMatchArray | null> {
  const pattern = new RegExp(`/kursanci/(${UUID})/egzamin/(${UUID})`);
  for (const href of await hrefs(page, url)) {
    const match = href.match(pattern);
    if (match) return match;
  }
  return null;
}

async function requiredUuidAfter(
  page: Page,
  url: string,
  segment: string,
): Promise<string> {
  const found = await uuidAfter(page, url, segment);
  if (!found) {
    throw new Error(
      `No /${segment}/<uuid> link on ${url}; reseed, or the page stopped linking.`,
    );
  }
  return found;
}

export type ResolvedIds = { ids: SeedIds; placeholders: string[] };

export async function resolveSeedIds(page: Page): Promise<ResolvedIds> {
  await signInAs(page, "owner");

  const schoolSlug = (await hrefs(page, "/szkoly"))
    .map((href) => href.split("/")[2])
    .find(
      (candidate) =>
        candidate && !candidate.includes("[") && !candidate.includes("?"),
    );
  if (!schoolSlug)
    throw new Error(
      "No school link on /szkoly; is the owner a member of anything?",
    );

  const panel = `/szkoly/${schoolSlug}`;
  const schoolCourseUuid = await requiredUuidAfter(
    page,
    `${panel}/kursanci`,
    "kursanci",
  );
  const staffUuid = await requiredUuidAfter(
    page,
    `${panel}/pracownicy`,
    "pracownicy",
  );
  const branchUuid = await requiredUuidAfter(
    page,
    `${panel}/szkola/oddzialy`,
    "oddzialy",
  );

  const ownerExam = await examPairOn(page, `${panel}/kursanci/egzaminy`);

  const optional: Record<string, string | null> = {
    schoolExamUuid: ownerExam ? ownerExam[2] : null,
    theorySessionUuid: await uuidAfter(
      page,
      `${panel}/kursanci/teoria`,
      "teoria",
    ),
    instructorUuid: await uuidAfter(
      page,
      `${panel}/kursanci/oczekujacy`,
      "instruktorzy",
    ),
    lessonUuid: await uuidAfter(page, `${panel}/lekcje/przeszle`, "lekcje"),
    courseOfferUuid: await uuidAfter(page, `${panel}/finanse/cennik`, "cennik"),
  };

  // An instructor reaches only their own learners, so a card taken from the
  // owner's list answers "nie znaleziono" for them and every audit that follows
  // measures the error page instead of the screen.
  await signInAs(page, "instructor");
  const instructorCourseUuid = await requiredUuidAfter(
    page,
    `${panel}/kursanci`,
    "kursanci",
  );
  // The same list, read again through the narrower scope. The owner's exam
  // belongs to somebody else's learner, so the sheet answered "nie znaleziono"
  // for the instructor and the audit measured the error page.
  const instructorExam = await examPairOn(page, `${panel}/kursanci/egzaminy`);
  optional.instructorExamUuid = instructorExam ? instructorExam[2] : null;

  await signInAs(page, "student");
  const learnerCourseUuid = await requiredUuidAfter(
    page,
    "/moje-kursy",
    "moje-kursy",
  );

  const categoryHrefs = await hrefs(page, "/teoria");
  const theoryCategoryId = categoryHrefs
    .map((href) => href.split("/teoria/kategorie/")[1]?.split("?")[0])
    .find(Boolean);
  if (!theoryCategoryId) throw new Error("No theory category link on /teoria.");

  const placeholders = Object.entries(optional)
    .filter(([, value]) => !value)
    .map(([key]) => key);

  return {
    placeholders,
    ids: {
      schoolSlug,
      schoolCourseUuid,
      instructorCourseUuid,
      staffUuid,
      branchUuid,
      learnerCourseUuid,
      theoryCategoryId,
      // A tab name is part of the address, not a record.
      studentTab: "podsumowanie",
      schoolExamUuid: optional.schoolExamUuid ?? PLACEHOLDER_UUID,
      examCourseUuid: ownerExam ? ownerExam[1] : schoolCourseUuid,
      instructorExamUuid: optional.instructorExamUuid ?? PLACEHOLDER_UUID,
      instructorExamCourseUuid: instructorExam
        ? instructorExam[1]
        : instructorCourseUuid,
      theorySessionUuid: optional.theorySessionUuid ?? PLACEHOLDER_UUID,
      instructorUuid: optional.instructorUuid ?? PLACEHOLDER_UUID,
      lessonUuid: optional.lessonUuid ?? PLACEHOLDER_UUID,
      courseOfferUuid: optional.courseOfferUuid ?? PLACEHOLDER_UUID,
      // Addresses behind a switched-off module: the proxy answers before any
      // record is looked up, so the value only has to have the right shape.
      anyUuid: PLACEHOLDER_UUID,
      anyStepSlug: "przed-kursem",
      anyCitySlug: "warszawa",
      // A confirmation link nobody issued, so the page shows its error state.
      anyUid: "MQ",
      anyToken: "aaaaaa-0000000000000000000000000000000a",
    },
  };
}
