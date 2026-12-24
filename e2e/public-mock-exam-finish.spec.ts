import { expect, test } from "@playwright/test";

// L26-HYG-07 slice 2/2. Seven of the eight exam-session routes translated
// Django's payload for the browser and one did not: the *public* finish route
// handed `startedAt` / `serverNow` / `globalDeadlineAt` through as ISO strings
// where the client reads `startedAtMs` / `serverNowMs` / `globalDeadlineAtMs` as
// numbers. The client cast the JSON instead of parsing it, so nothing failed:
// after finishing a free mock exam those three fields were simply `undefined`
// behind a type that promises numbers.
//
// It is the anonymous exam, so this needs no login and no seeded account, which
// is also why it was the least likely route to be noticed by hand.
test("free mock exam finishes with a shape the browser reads", async ({
  request,
}) => {
  const created = await request.post("/api/public/theory/exam-session", {
    data: { licenseCategory: "B" },
  });
  expect(created.status()).toBe(201);

  const session = await created.json();
  expect(typeof session.startedAtMs, "start sesji przychodzi jako liczba").toBe(
    "number",
  );

  const finished = await request.post(
    `/api/public/theory/exam-session/${session.sessionId}/finish`,
  );
  expect(finished.status()).toBe(200);

  const payload = await finished.json();
  expect(payload.status).toBe("finished");

  // The three fields the untranslated payload was missing, asserted by name
  // rather than by shape: a snapshot would have passed on the broken version too,
  // because the object was full, just full of the wrong keys.
  for (const field of ["startedAtMs", "serverNowMs", "globalDeadlineAtMs"]) {
    expect(typeof payload[field], `${field} po zakończeniu egzaminu`).toBe(
      "number",
    );
  }
  for (const field of ["startedAt", "serverNow", "globalDeadlineAt"]) {
    expect(
      payload[field],
      `${field} nie powinno przeciec z Django`,
    ).toBeUndefined();
  }
});
