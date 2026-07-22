import {
    EMPTY_WORK_PERMISSIONS,
    type CapabilityName,
    type SchoolPolicy,
    type WorkPermissions,
} from '@/lib/work-permissions';
import { safeGet } from '@/utils/safeGet';

// Builds the policy payload the backend emits, stated in the vocabulary the web
// now speaks (ABAC-04). Tests grant capabilities directly instead of guessing
// which permission keys resolve to them — that mapping lives only in
// apps/backend/apps/schools/capabilities.py and is tested there.
export const buildSchoolPolicy = (
    granted: readonly CapabilityName[] = [],
    permissions: Partial<WorkPermissions> = {},
): SchoolPolicy => {
    const modules: SchoolPolicy['capabilities']['modules'] = {};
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
        const current = safeGet(modules, scope) ?? {
            view: false,
            manage: false,
        };
        Object.assign(modules, {
            [scope]:
                name === 'manage'
                    ? { view: true, manage: true }
                    : { ...current, view: true },
        });
    }

    return {
        permissions: { ...EMPTY_WORK_PERMISSIONS, ...permissions },
        capabilities: { modules, actions },
    };
};
