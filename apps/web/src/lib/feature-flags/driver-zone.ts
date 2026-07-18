// Driver Zone (`/strefa-kierowcy`) demo/pilot visibility policy.
//
// When the `driverZone` module flag is off (see `resolve.ts`) the module is
// scoped down to the learner journey ("Droga do prawa jazdy") and approved
// contextual materials; everything else (hub, aktualności, kariera kierowcy,
// oferty pracy, moderation, crowdsourcing) is hidden — both in navigation and
// via direct URL (`src/proxy.ts`). Owner decision 2026-07-17 (L26-DZ-01).

const DRIVER_ZONE_PREFIX = '/strefa-kierowcy';

/** Where hidden Driver Zone routes redirect while the module flag is off. */
export const DRIVER_ZONE_VISIBLE_ENTRY = `${DRIVER_ZONE_PREFIX}/droga-do-prawa-jazdy`;

// First path segment under `/strefa-kierowcy` that stays visible in demo/pilot.
const VISIBLE_SEGMENTS: ReadonlySet<string> = new Set([
    'droga-do-prawa-jazdy',
    'preferencje',
    'dla-mnie',
    'formalnosci',
    'egzamin',
    'narzedzia',
    'po-zdaniu',
    'materialy',
]);

// Carved out of an otherwise-visible segment: submitting material is
// crowdsourcing, hidden even though browsing `materialy` stays visible.
const HIDDEN_PATHS: readonly string[] = [
    `${DRIVER_ZONE_PREFIX}/materialy/zglos`,
];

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

    if (
        HIDDEN_PATHS.some(
            (hidden) => path === hidden || path.startsWith(`${hidden}/`),
        )
    ) {
        return true;
    }

    const segment = path.slice(DRIVER_ZONE_PREFIX.length + 1).split('/')[0];

    return !VISIBLE_SEGMENTS.has(segment);
};
