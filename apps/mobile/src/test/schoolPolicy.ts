import {
    type CapabilityName,
    type SchoolPolicy,
} from '@/lib/permissions/capabilities';
import {
    EMPTY_WORK_PERMISSIONS,
    type Capabilities,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';

// Builds the policy payload the backend emits, stated in the vocabulary mobile
// now speaks (ABAC-04). Tests grant capabilities directly instead of guessing
// which permission keys resolve to them — that mapping lives only in
// apps/backend/apps/schools/capabilities.py and is tested there.
export function buildSchoolPolicy(
    granted: readonly CapabilityName[] = [],
    permissions: Partial<WorkPermissions> = {},
    modules: readonly string[] = [],
): SchoolPolicy {
    const moduleCapabilities: Capabilities['modules'] = {};
    const actions: Capabilities['actions'] = {};

    for (const capability of granted) {
        const separatorIndex = capability.indexOf(':');
        const scope = capability.slice(0, separatorIndex);
        const name = capability.slice(separatorIndex + 1);

        if (scope === 'action') {
            actions[name] = true;
            continue;
        }

        // manage implies view, exactly as the backend resolves it.
        const current = moduleCapabilities[scope] ?? {
            view: false,
            manage: false,
        };
        moduleCapabilities[scope] =
            name === 'manage'
                ? { view: true, manage: true }
                : { ...current, view: true };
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
    };
}
