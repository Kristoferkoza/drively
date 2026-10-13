import { expect, request, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { demoOwner, demoStudent, firstSchoolSlug } from "./helpers";

// AUDPO-04. 02:15 summer time to 03:15 winter time is two hours on the road and one on
// the clock; the calendar reads the length the backend computed from the offsets.
const BACKEND = process.env.DRIVELY_E2E_BACKEND_URL ?? "http://127.0.0.1:8000";

// The next night the clocks go back in Warsaw: the last Sunday of October still ahead.
const nextFallBack = (): string => {
  const soon = Date.now() + 2 * 86_400_000;
  for (let year = new Date().getUTCFullYear(); ; year += 1) {
    const day = new Date(Date.UTC(year, 9, 31));
    day.setUTCDate(31 - day.getUTCDay());
    if (day.getTime() > soon) return day.toISOString().slice(0, 10);
  }
};

test("a drive across the repeated October hour lasts two hours in the learner calendar", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  const date = nextFallBack();

  const api = await request.newContext({ baseURL: BACKEND });
  const token = await api.post("/api/v1/auth/token/", {
    data: { email: demoOwner.email, password: demoOwner.password },
  });
  expect(token.ok()).toBe(true);
  const headers = { Authorization: `Bearer ${(await token.json()).access}` };
  const lessons = `/api/v1/schools/memberships/${slug}/lessons/`;

  const options = await (
    await api.get(`${lessons}options/?category=B`, { headers })
  ).json();
  const course = options.students.find(
    (student: { email: string }) => student.email === demoStudent.email,
  );
  const instructor = options.instructors.find(
    (candidate: { categories: string[] }) => candidate.categories.includes("B"),
  );
  const vehicle = options.vehicles.find(
    (candidate: { category: string; inspectionExpired: boolean }) =>
      candidate.category === "B" && !candidate.inspectionExpired,
  );
  expect(
    course && instructor && vehicle,
    "a demo course, instructor and car",
  ).toBeTruthy();

  const created = await api.post(lessons, {
    headers,
    data: {
      enrollmentUuid: course.uuid,
      instructorUuid: instructor.uuid,
      vehicleUuid: vehicle.uuid,
      category: "B",
      startsAt: `${date}T02:15:00+02:00`,
      endsAt: `${date}T03:15:00+01:00`,
      extendAvailability: true,
    },
  });
  expect(created.status(), await created.text()).toBe(201);
  const lessonUuid = (await created.json()).uuid;

  try {
    await signInAs(page, "student");
    await page.goto(`/moje-kursy/${course.uuid}/jazdy?dzien=${date}`);
    await page.getByRole("button", { name: /02:15/ }).first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("Długość jazdy")).toBeVisible();
    await expect(sheet.getByText("2 godz.")).toBeVisible();
  } finally {
    // The demo course keeps no trace of the night drive for the next run.
    await api.post(`${lessons}${lessonUuid}/cancel/`, {
      headers,
      data: { reason: "Test e2e nocy zmiany czasu." },
    });
    await api.dispose();
  }
});
