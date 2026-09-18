import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// FORM-05. `LessonBackdatedScheduleDialog` builds its default values in the
// component body, so every render hands `useDialogFormReset` a fresh object.
// While that identity was an effect dependency the reset ran after every
// render and wiped whatever had just been typed, which made the whole window
// unusable rather than merely awkward.
//
// The dialog stays unmemoized on purpose: memoizing it there would move the
// guarantee back into the caller, and the next caller that forgets would break
// the same way. Leaving it as it is makes this a test of the hook.
const LOCATION = "plac manewrowy przy Wale Miedzeszynskim";

test("the backdated lesson dialog keeps what the office types into it", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);
  await page
    .getByRole("button", { name: "Wpisz jazdę, która się odbyła" })
    .click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  // Character by character, because a single `fill` can be read back in the
  // instant before the reset fires; a field wiped on every keystroke never
  // holds the whole string.
  const location = dialog.getByLabel("Lokalizacja startu");
  await location.pressSequentially(LOCATION);
  await expect(location).toHaveValue(LOCATION);

  // A second field forces another render of the dialog, which is what used to
  // clear the first one.
  const duration = dialog.getByLabel("Długość jazdy");
  await duration.fill("90");

  await expect(duration).toHaveValue("90");
  await expect(location).toHaveValue(LOCATION);
});
