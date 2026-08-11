// Driver Zone (`/strefa-kierowcy`) demo/pilot visibility policy.
//
// When the `driverZone` module flag is off (see `resolve.ts`) the module is
// scoped down to the learner journey ("Droga do prawa jazdy") and approved
// contextual materials; everything else (the hub, aktualności and the editorial
// queue) is hidden, both in navigation and via direct URL (`src/proxy.ts`).
// Owner decision 2026-07-17 (L26-DZ-01).
//
// The list shrank on 2026-08-11 with the module itself: preferencje, dla-mnie,
// narzedzia and materialy/zglos left the product, so naming them here read as a
// visibility decision about routes nobody can reach.

const DRIVER_ZONE_PREFIX = '/strefa-kierowcy';

/** Where hidden Driver Zone routes redirect while the module flag is off. */
export const DRIVER_ZONE_VISIBLE_ENTRY = `${DRIVER_ZONE_PREFIX}/droga-do-prawa-jazdy`;

// First path segment under `/strefa-kierowcy` that stays visible in demo/pilot.
const VISIBLE_SEGMENTS: ReadonlySet<string> = new Set([
    'droga-do-prawa-jazdy',
    'formalnosci',
    'egzamin',
    'po-zdaniu',
    'materialy',
]);

const stripTrailingSlash = (pathname: string): string =>
    pathname.length > 1 && pathname.endsWith('/')
        ? pathname.slice(0, -1)
        : pathname;

/**
 * Whether a Driver Zone route must be hidden while the `driverZone` module flag
 * is off. Returns false for anything outside `/strefa-kierowcy`, so callers may
 * pass any pathname. The flag itself is checked separately (`isModuleEnabled`).
 */
export const isDriverZoneRouteHidden = (pathname: string): boolean => {
    const path = stripTrailingSlash(pathname);

    if (
        path !== DRIVER_ZONE_PREFIX &&
        !path.startsWith(`${DRIVER_ZONE_PREFIX}/`)
    ) {
        return false;
    }

    // The hub aggregates the entire module.
    if (path === DRIVER_ZONE_PREFIX) {
        return true;
    }

    const segment = path.slice(DRIVER_ZONE_PREFIX.length + 1).split('/')[0];

    return !VISIBLE_SEGMENTS.has(segment);
};
