import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// SCOPE-01 and SCOPE-02: the pilot has no marketplace, no driver zone and no
// online payments. The proxy answers
// 404 for their route trees, the sitemap does not list them, and no menu on the
// surfaces that stay may point at them. Both halves are read off the running
// product rather than off the flag module: a stale build directory answers 404
// for routes that exist, which is why the control routes have to answer 200
// first, and a menu filter can drift from the proxy, which is why the anchors
// are collected from rendered pages, drawers included.

const DISABLED_PREFIXES = [
  "/szkoly-jazdy",
  "/wyszukiwarka",
  "/strefa-kierowcy",
  "/redakcja",
  "/api/funnel",
  "/platnosci",
];

// SCOPE-02 switched the payments tree off and kept the two back-office screens
// that settle money already taken. Restated here rather than imported: this
// spec reads the running product, and a filter that shared the app's module
// would agree with it by construction.
const PAYMENT_ROUTES_THAT_STAY = [
  "/platnosci/operacje",
  "/platnosci/reklamacje",
];

const isUnder = (href: string, prefix: string) =>
  href === prefix ||
  href.startsWith(`${prefix}/`) ||
  href.startsWith(`${prefix}?`);

const pointsIntoDisabledTree = (href: string) =>
  !PAYMENT_ROUTES_THAT_STAY.some((route) => isUnder(href, route)) &&
  DISABLED_PREFIXES.some((prefix) => isUnder(href, prefix));

type Visitor = "anonymous" | "student";

// One address from every tree and every level of it, seeded routes only, so a
// 404 here can only mean the switch and never a missing record. The 12-point
// training page is the youngest of the lot: it arrived after the pilot decision
// and goes with the rest of the zone.
const DISABLED_ROUTES: { path: string; as: Visitor }[] = [
  { path: "/szkoly-jazdy", as: "anonymous" },
  { path: "/szkoly-jazdy/warszawa", as: "anonymous" },
  { path: "/szkoly-jazdy/warszawa/warszawa-autowera", as: "anonymous" },
  { path: "/wyszukiwarka", as: "student" },
  { path: "/wyszukiwarka/wybierz-kategorie", as: "student" },
  { path: "/wyszukiwarka/szkoly?kategoria=B", as: "student" },
  { path: "/strefa-kierowcy", as: "student" },
  { path: "/strefa-kierowcy/droga-do-prawa-jazdy", as: "anonymous" },
  { path: "/strefa-kierowcy/formalnosci", as: "anonymous" },
  { path: "/strefa-kierowcy/egzamin", as: "anonymous" },
  { path: "/strefa-kierowcy/po-zdaniu", as: "anonymous" },
  {
    path: "/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach",
    as: "anonymous",
  },
  { path: "/strefa-kierowcy/aktualnosci", as: "anonymous" },
  { path: "/strefa-kierowcy/materialy", as: "anonymous" },
  { path: "/strefa-kierowcy/materialy/zapisane", as: "student" },
  { path: "/redakcja/zgloszenia", as: "student" },
  { path: "/platnosci/cennik", as: "student" },
];

// The checkout result lives on /platnosci/<sessionUuid>, and a session only
// exists once someone has bought something, which the pilot lane cannot do.
// An invented uuid would answer 404 with the flag on too, so it would prove
// nothing here; that the address belongs to the marketplace is asserted in
// tests/lib/feature-flags/module-routes.test.ts instead.

// What the pilot keeps: the landing, the page for schools, a legal document,
// the mock exam and the panel. These answer 200, or the 404s above prove
// nothing.
const CONTROL_ROUTES: { path: string; as: Visitor }[] = [
  { path: "/", as: "anonymous" },
  { path: "/dla-szkol-jazdy", as: "anonymous" },
  { path: "/regulamin", as: "anonymous" },
  { path: "/egzamin-teoretyczny", as: "anonymous" },
  { path: "/strona-glowna", as: "student" },
];

async function visitAs(page: Page, who: Visitor) {
  if (who === "student") await signInAs(page, "student");
  else await page.context().clearCookies();
}

async function hrefsOn(page: Page): Promise<string[]> {
  return page
    .locator("a[href]")
    .evaluateAll((anchors) =>
      anchors.map((anchor) => anchor.getAttribute("href") ?? ""),
    );
}

test("every switched-off route answers 404 and every control route answers 200", async ({
  page,
}) => {
  for (const route of CONTROL_ROUTES) {
    await visitAs(page, route.as);
    const response = await page.goto(route.path);
    expect(response?.status(), `${route.path} has to stay reachable`).toBe(200);
  }

  for (const route of DISABLED_ROUTES) {
    await visitAs(page, route.as);
    const response = await page.goto(route.path);
    expect(response?.status(), `${route.path} has to be gone`).toBe(404);
    // The site's own not-found page, not a blank tab and not a login redirect.
    await expect(
      page.getByRole("heading", { name: "Nie znaleziono strony" }),
    ).toBeVisible();
  }
});

test("the funnel beacon is gone with the search it measured", async ({
  request,
}) => {
  const response = await request.post("/api/funnel", {
    data: { eventType: "SCHOOL_LISTED", sessionKey: "pilot-scope-spec" },
  });
  expect(response.status()).toBe(404);
});

test("the sitemap advertises none of the switched-off trees", async ({
  request,
}) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);

  const paths = [
    ...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
  ].map((match) => new URL(match[1]).pathname);
  expect(paths).toContain("/");
  expect(paths).toContain("/regulamin");
  expect(paths.filter(pointsIntoDisabledTree)).toEqual([]);
});

test("no menu on the public site points at a switched-off route", async ({
  page,
}) => {
  for (const path of [
    "/",
    "/dla-szkol-jazdy",
    "/egzamin-teoretyczny",
    "/regulamin",
  ]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    expect(
      (await hrefsOn(page)).filter(pointsIntoDisabledTree),
      `${path} at 1440px`,
    ).toEqual([]);
  }

  // The drawer renders its links only once opened.
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Otwórz menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    (await hrefsOn(page)).filter(pointsIntoDisabledTree),
    "the drawer",
  ).toEqual([]);
});

// The profile tab sits outside /platnosci, so the switch does not take it: without
// online sales it must hold only the access a school opens, under its own name.
test("the profile keeps only the theory access, under its own name", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/profil/platnosci");

  await expect(
    page.getByRole("link", { name: "Dostęp do teorii" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("heading", { level: 2, name: "Dostęp do teorii" }),
  ).toBeVisible();
  await expect(
    page.getByText("Aktywne dostępy", { exact: true }),
  ).toBeVisible();
  for (const card of [
    "Kod promocyjny",
    "Wykorzystane kody promocyjne",
    "Subskrypcje",
    "Historia płatności",
    "Opłacone płatności",
  ]) {
    await expect(page.getByText(card, { exact: true }), card).toHaveCount(0);
  }
});

test("no menu in the panel points at a switched-off route", async ({
  page,
}) => {
  await signInAs(page, "student");
  for (const path of [
    "/strona-glowna",
    "/moje-kursy",
    "/moje-kursy/jazdy-doszkalajace",
    "/moje-kursy/uslugi",
    "/teoria",
    "/kalendarz",
    "/powiadomienia",
    "/profil/powiazania",
  ]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    expect(
      (await hrefsOn(page)).filter(pointsIntoDisabledTree),
      `${path} at 1440px`,
    ).toEqual([]);
  }

  // The bottom bar keeps the remaining views in a sheet.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/strona-glowna");
  await page.getByRole("button", { name: "Pokaż więcej widoków" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    (await hrefsOn(page)).filter(pointsIntoDisabledTree),
    "the overflow sheet",
  ).toEqual([]);

  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  const schoolSlug = await firstSchoolSlug(page, "demo właścicielki");
  for (const path of [
    `/szkoly/${schoolSlug}`,
    `/szkoly/${schoolSlug}/analityka`,
  ]) {
    await page.goto(path);
    expect((await hrefsOn(page)).filter(pointsIntoDisabledTree), path).toEqual(
      [],
    );
  }
});
