export type ModuleId = 'driverZone' | 'marketplace' | 'premium';

const ENABLED_VALUES = new Set(['1', 'true', 'on']);

// Every registered module is off until its variable says otherwise. Two of the
// three are switched off by a product decision rather than by an unfinished
// build (SCOPE-01, `docs/backlog/pilot-2026.md` par.1: no marketplace and no
// driver zone until 2027), and premium stays deferred (PRODUCT.md par.9,
// QA-DOCS-003). In all three cases an unset variable must not put the surface
// live by accident, so only an explicit enabling value turns a module on.
const isExplicitlyEnabled = (rawValue: string | undefined): boolean =>
    rawValue !== undefined && ENABLED_VALUES.has(rawValue.trim().toLowerCase());

// Each branch spells its variable out in full, and that is the whole point:
// Next substitutes a value only for a literal `process.env.NEXT_PUBLIC_X`. A
// registry mapping a module id to a variable name has to look that name up
// dynamically, which the bundler cannot see through, so in the browser every
// module resolves to enabled. `feature-flags.test.ts` guards the read shape.
export const isModuleEnabled = (moduleId: ModuleId): boolean => {
    switch (moduleId) {
        case 'driverZone':
            return isExplicitlyEnabled(
                process.env.NEXT_PUBLIC_FEATURE_DRIVER_ZONE,
            );
        case 'marketplace':
            return isExplicitlyEnabled(
                process.env.NEXT_PUBLIC_FEATURE_MARKETPLACE,
            );
        case 'premium':
            return isExplicitlyEnabled(process.env.NEXT_PUBLIC_FEATURE_PREMIUM);
    }
};
