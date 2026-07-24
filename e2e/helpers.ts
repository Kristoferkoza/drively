import type { ConsoleMessage, Page, Request } from "@playwright/test";

export type PageTelemetry = {
  consoleErrors: string[];
  failedRequests: string[];
};

// Collects console errors and failed/5xx-4xx requests for assertions in smoke
// specs. Attach before the first navigation.
export function trackPageTelemetry(page: Page): PageTelemetry {
  const telemetry: PageTelemetry = { consoleErrors: [], failedRequests: [] };
  page.on("console", (message: ConsoleMessage) => {
    if (message.type() === "error") telemetry.consoleErrors.push(message.text());
  });
  page.on("requestfailed", (request: Request) => {
    telemetry.failedRequests.push(`${request.method()} ${request.url()} -> ${request.failure()?.errorText ?? "failed"}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400) {
      telemetry.failedRequests.push(`${response.request().method()} ${response.url()} -> HTTP ${response.status()}`);
    }
  });
  return telemetry;
}

export async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

// Committed demo credentials from apps/backend/apps/common/demo_seed/constants.py.
// These are public seed data for local environments, not secrets.
export const demoStudent = {
  email: process.env.DRIVELY_E2E_EMAIL ?? "student@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};

export const demoOwner = {
  email: process.env.DRIVELY_E2E_OWNER_EMAIL ?? "owner@drively.com",
  password: process.env.DRIVELY_E2E_PASSWORD ?? "StrongPass123!",
};
