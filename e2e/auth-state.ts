import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { Browser, BrowserContext, Cookie, Page } from "@playwright/test";
import { chromium } from "@playwright/test";

import { demoInstructor, demoOwner, demoStudent } from "./helpers";

// The app names this cookie; the harness must not guess it.
const REFRESH_TOKEN_COOKIE = "drively_refresh";

/**
 * One sign-in per role for the whole run, instead of one per spec (L26-HYG-19).
 *
 * `SEC-02` throttles login at 10/min per address and 5/min per account. Sixty
 * three sign-ins as two demo accounts inside a few minutes cannot fit in that,
 * so the suite failed on `page.waitForURL` across dozens of unrelated screens
 * and read as a mass regression. The throttle is right; asking for a fresh
 * session in every spec was not.
 *
 * The state files hold live session cookies for the demo accounts, so they live
 * in the gitignored runtime directory and never in the repository.
 */
export type DemoRole = "owner" | "student" | "instructor";

const STATE_DIR = path.join(".claude", "runtime", "playwright", "auth");

const CREDENTIALS: Record<DemoRole, { email: string; password: string }> = {
  owner: demoOwner,
  student: demoStudent,
  instructor: demoInstructor,
};

export const statePath = (role: DemoRole) =>
  path.join(STATE_DIR, `${role}.json`);

async function signInOnce(browser: Browser, role: DemoRole, baseURL: string) {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  const { email, password } = CREDENTIALS[role];

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), {
    timeout: 30000,
  });

  // Save the access token, drop the refresh token.
  //
  // Every worker reuses this one file, and the backend rotates refresh tokens
  // with blacklisting, so the first worker to refresh invalidates the token for
  // all the others and they start answering 401 on every authenticated read.
  // Without a refresh cookie no worker can rotate: the access token carries the
  // whole run, and if a run ever outlives it the page renders as a signed-out
  // reader, which is a visible failure instead of a cascade.
  const state = await context.storageState();
  writeFileSync(
    statePath(role),
    JSON.stringify(
      {
        ...state,
        cookies: state.cookies.filter(
          (cookie) => cookie.name !== REFRESH_TOKEN_COOKIE,
        ),
      },
      null,
      2,
    ),
  );
  await context.close();
}

/** Playwright `globalSetup`: two sign-ins, then every spec reuses them. */
export default async function globalSetup() {
  const baseURL = process.env.DRIVELY_WEB_URL ?? "http://localhost:3001";
  mkdirSync(STATE_DIR, { recursive: true });

  const browser = await chromium.launch();
  try {
    // Serial on purpose: three logins a second apart stay far inside the budget,
    // and doing them in parallel would be the same mistake in miniature.
    for (const role of ["owner", "student", "instructor"] as const) {
      await signInOnce(browser, role, baseURL);
    }
  } finally {
    await browser.close();
  }
}

export function readStoredCookies(role: DemoRole): Cookie[] {
  const file = statePath(role);
  if (!existsSync(file)) {
    throw new Error(
      `no saved session for ${role} at ${file} - globalSetup did not run, or the sign-in failed`,
    );
  }
  return JSON.parse(readFileSync(file, "utf8")).cookies as Cookie[];
}

/**
 * Adopts the saved session on an existing page.
 *
 * Cookies rather than `test.use({ storageState })` because a context is fixed at
 * creation, and at least one spec switches role between routes inside a single
 * test. The old cookies are cleared first so switching really switches.
 */
export async function signInAs(page: Page, role: DemoRole): Promise<void> {
  const context: BrowserContext = page.context();
  await context.clearCookies();
  await context.addCookies(readStoredCookies(role));
}
