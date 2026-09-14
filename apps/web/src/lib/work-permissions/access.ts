import { safeGet } from '@/utils/safe-get';

import type {
    Capabilities,
    DataScope,
    SchoolModule,
    WorkPermissions,
} from './schemas';

// The backend is the only place that knows WHICH permission keys a
// module or action requires (apps/backend/apps/schools/capabilities.py). It
// resolves them per membership and emits the answer as `capabilities`; the web
// only names what it needs. The key groups that used to live here were a copy of
// that policy and drifted silently, the names below are shared vocabulary, and
// the backend↔web↔mobile parity test pins them.
//
/**
 * Read only by `validate-policy-parity.mjs`, which parses this file from outside the project graph. @knipignore
 */
export type CapabilityModule =
    | 'lessons'
    | 'students'
    | 'documents'
    | 'exams'
    | 'staff'
    | 'vehicles'
    | 'pricing'
    | 'reviews'
    | 'finances'
    | 'settings'
    | 'announcements'
    | 'availability'
    | 'chat';

/** @knipignore Read by the parity validator, see `CapabilityModule` above. */
export type CapabilityAction =
    | 'view_lesson_documentation'
    | 'edit_lesson_documentation'
    | 'sign_lesson_documentation'
    | 'correct_lesson_documentation'
    | 'view_lesson_documentation_audit'
    | 'export_lesson_documentation'
    | 'view_teaching_notes'
    | 'edit_teaching_notes'
    | 'manage_staff_permissions'
    | 'manage_own_availability'
    | 'manage_school_availability'
    | 'sign_completion_certificate'
    | 'manage_school_operations';

export type CapabilityName =
    | `${CapabilityModule}:view`
    | `${CapabilityModule}:manage`
    | `action:${CapabilityAction}`;

// Everything the client needs to answer an authorization or navigation question.
// `SchoolDetails` and `SchoolAccess` both satisfy it structurally.
export interface SchoolPolicy {
    permissions: WorkPermissions;
    capabilities: Capabilities;
    modules: SchoolModule[];
    // Whose rows the membership reaches: the one gate the panel reads
    // off the reach rather than off a capability is the pair of documents
    // that are one per centre by law.
    dataScope: DataScope;
}

// The backend sends only the modules this membership reaches, so
// presence is the whole question, the client never re-decides it.
export const hasSchoolModule = (
    modules: readonly SchoolModule[],
    key: string,
): boolean => modules.some((module) => module.key === key);

// Narrows any authorization-carrying payload to just the policy. Client
// components get the three fields they need instead of the whole school record.
export const toSchoolPolicy = ({
    permissions,
    capabilities,
    modules,
    dataScope,
}: SchoolPolicy): SchoolPolicy => ({
    permissions,
    capabilities,
    modules,
    dataScope,
});

export const hasCapability = (
    capabilities: Capabilities,
    capability: CapabilityName,
): boolean => {
    const separatorIndex = capability.indexOf(':');
    const scope = capability.slice(0, separatorIndex);
    const name = capability.slice(separatorIndex + 1);

    // A capability the backend no longer emits reads as denied, never granted.
    if (scope === 'action') {
        return safeGet(capabilities.actions, name) === true;
    }

    const resolved = safeGet(capabilities.modules, scope);
    if (!resolved) return false;

    return name === 'manage' ? resolved.manage : resolved.view;
};
