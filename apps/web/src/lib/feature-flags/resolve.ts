export type ModuleId = 'driverZone' | 'marketplace' | 'premium';

const ENABLED_VALUES = new Set(['1', 'true', 'on']);

// Every registered module is off until its variable says otherwise. Two of the
// three are off by a product decision rather than an unfinished build, so an
// unset variable must never put a surface live by accident.
const isExplicitlyEnabled = (rawValue: string | undefined): boolean =>
    rawValue !== undefined && ENABLED_VALUES.has(rawValue.trim().toLowerCase());

// Each branch spells its variable out in full: Next substitutes a value only for
// a literal `process.env.NEXT_PUBLIC_X`. A registry looking the name up
// dynamically is invisible to the bundler, so in the browser every module is on.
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
