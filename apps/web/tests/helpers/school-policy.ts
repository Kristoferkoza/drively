import {
    EMPTY_WORK_PERMISSIONS,
    type CapabilityName,
    type DataScope,
    type SchoolPolicy,
    type WorkPermissions,
} from '@/lib/work-permissions';
import { safeGet } from '@/utils/safe-get';

// Builds the policy payload the backend emits, stated in the vocabulary the web
// now speaks (ABAC-04). Tests grant capabilities directly instead of guessing
// which permission keys resolve to them, that mapping lives only in
// apps/backend/apps/schools/capabilities.py and is tested there.
export const buildSchoolPolicy = (
    granted: readonly CapabilityName[] = [],
    permissions: Partial<WorkPermissions> = {},
    modules: readonly string[] = [],
    dataScope: DataScope = 'school',
): SchoolPolicy => {
    const moduleCapabilities: SchoolPolicy['capabilities']['modules'] = {};
    const actions: SchoolPolicy['capabilities']['actions'] = {};

    for (const capability of granted) {
        const separatorIndex = capability.indexOf(':');
        const scope = capability.slice(0, separatorIndex);
        const name = capability.slice(separatorIndex + 1);

        if (scope === 'action') {
            Object.assign(actions, { [name]: true });
            continue;
        }

        // manage implies view, exactly as the backend resolves it.
        const current = safeGet(moduleCapabilities, scope) ?? {
            view: false,
            manage: false,
        };
        Object.assign(moduleCapabilities, {
            [scope]:
                name === 'manage'
                    ? { view: true, manage: true }
                    : { ...current, view: true },
        });
    }

    return {
        permissions: { ...EMPTY_WORK_PERMISSIONS, ...permissions },
        capabilities: { modules: moduleCapabilities, actions },
        modules: modules.map((key) => ({
            key,
            label: key,
            description: key,
            icon: key,
            platforms: ['web', 'mobile'],
        })),
        dataScope,
    };
};
