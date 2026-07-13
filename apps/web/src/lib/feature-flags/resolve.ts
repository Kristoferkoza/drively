import { getModuleFlagDefinition, type ModuleId } from './constants';

const DISABLED_VALUES = new Set(['0', 'false', 'off']);

// Generic module-visibility flag resolution. Every registered module
// defaults to enabled so registering a module here never changes current
// behavior until someone explicitly sets its env var to a disabled value.
export const isModuleEnabled = (moduleId: ModuleId): boolean => {
    const { envVar } = getModuleFlagDefinition(moduleId);
    const rawValue = process.env[envVar];

    if (rawValue === undefined) {
        return true;
    }

    return !DISABLED_VALUES.has(rawValue.trim().toLowerCase());
};
