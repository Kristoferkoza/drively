export type ModuleId = 'driverZone' | 'premium';

const DISABLED_VALUES = new Set(['0', 'false', 'off']);

// Every registered module defaults to enabled, so registering one never changes
// current behavior until someone explicitly sets its variable to a disabled
// value.
const isEnabled = (rawValue: string | undefined): boolean =>
    rawValue === undefined ||
    !DISABLED_VALUES.has(rawValue.trim().toLowerCase());

/**
 * Module-visibility flag resolution.
 *
 * Each branch spells its variable out in full, and that is the whole point:
 * Next substitutes a value only for a literal `process.env.NEXT_PUBLIC_X`. A
 * registry mapping a module id to a variable *name* has to look that name up
 * dynamically, which the bundler cannot see through, so in the browser the name
 * survives as a string, the lookup hits an empty `process` shim, and every
 * module resolves to enabled no matter what the deployment set. That is not a
 * hypothetical: it is what this file did until 2026-08-06, which is why
 * `feature-flags.test.ts` guards the shape of these reads rather than trusting
 * them. Node has no bundler, so no behavioral test can tell the two apart.
 */
export const isModuleEnabled = (moduleId: ModuleId): boolean => {
    switch (moduleId) {
        case 'driverZone':
            return isEnabled(process.env.NEXT_PUBLIC_FEATURE_DRIVER_ZONE);
        case 'premium':
            return isEnabled(process.env.NEXT_PUBLIC_FEATURE_PREMIUM);
    }
};
