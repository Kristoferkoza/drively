export type ModuleId = 'driverZone' | 'premium';

interface ModuleFlagDefinition {
    /** Env var read to resolve the module's enabled/disabled state. */
    envVar: string;
}

// Registry of module IDs that can be gated behind a feature flag. Add a new
// module here only once a demo/pilot hiding decision has actually been made
// for it; do not pre-register modules speculatively.
const MODULE_FLAGS: Record<ModuleId, ModuleFlagDefinition> = {
    driverZone: { envVar: 'NEXT_PUBLIC_FEATURE_DRIVER_ZONE' },
    premium: { envVar: 'NEXT_PUBLIC_FEATURE_PREMIUM' },
};

export const getModuleFlagDefinition = (
    moduleId: ModuleId,
): ModuleFlagDefinition =>
    // eslint-disable-next-line security/detect-object-injection -- moduleId is the closed ModuleId union, so the key always exists in MODULE_FLAGS.
    MODULE_FLAGS[moduleId];
