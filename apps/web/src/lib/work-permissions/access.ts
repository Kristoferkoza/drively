import { safeGet } from '@/utils/safeGet';

import type { Capabilities, SchoolModule, WorkPermissions } from './schemas';
import { hasPermission, type PermissionKey } from './utils';

// ABAC-04: the backend is the only place that knows WHICH permission keys a
// module or action requires (apps/backend/apps/schools/capabilities.py). It
// resolves them per membership and emits the answer as `capabilities`; the web
// only names what it needs. The key groups that used to live here were a copy of
// that policy and drifted silently — the names below are shared vocabulary, and
// the backend↔web↔mobile parity test pins them.
//
// Both unions stay exported even though nothing imports them: their only reader
// is `scripts/claude/validate-policy-parity.mjs`, which parses the source text
// for `export type` and lives outside the TypeScript project graph, so an
// unused-export report cannot see it. Un-exporting them turns the parity gate
// into an error instead of a check.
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
    | 'manage_school_availability';

export type CapabilityName =
    | `${CapabilityModule}:view`
    | `${CapabilityModule}:manage`
    | `action:${CapabilityAction}`;

// Everything the client needs to answer an authorization or navigation
// question: the raw layer-1 permission keys, the capabilities the backend
// resolved from them, and the modules it decided this membership reaches.
// `SchoolDetails` and `SchoolAccess` both satisfy it structurally.
export interface SchoolPolicy {
    permissions: WorkPermissions;
    capabilities: Capabilities;
    modules: SchoolModule[];
}

// SHELL-01: the backend sends only the modules this membership reaches, so
// presence is the whole question — the client never re-decides it.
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
}: SchoolPolicy): SchoolPolicy => ({ permissions, capabilities, modules });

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

export const hasAnyCapability = (
    capabilities: Capabilities,
    names: readonly CapabilityName[],
): boolean => names.some((name) => hasCapability(capabilities, name));

export const hasAnyPermission = (
    permissions: WorkPermissions,
    permissionKeys: readonly PermissionKey[],
): boolean =>
    permissionKeys.some((permissionKey) =>
        hasPermission(permissions, permissionKey),
    );

export const hasAllPermissions = (
    permissions: WorkPermissions,
    permissionKeys: readonly PermissionKey[],
): boolean =>
    permissionKeys.every((permissionKey) =>
        hasPermission(permissions, permissionKey),
    );
