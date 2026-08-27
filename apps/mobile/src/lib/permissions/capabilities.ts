import {
    type Capabilities,
    type SchoolModule,
    type WorkPermissions,
} from './workPermissions';

// ABAC-04: which permission keys a module or action requires is decided in one
// place, apps/backend/apps/schools/capabilities.py. The backend resolves it per
// membership and emits the answer; mobile only names the capability it needs.
// The local SECTION_VIEW_KEYS copy that used to live here was a third statement
// of the same policy (after the backend and the web) and drifted silently.
//
// Naming is the backend's own: "<module>:view", "<module>:manage",
// "action:<name>", matching capabilities.py::_capability_keys. Hiding a section
// is still not authorization, the backend re-guards every read and write.
/**
 * Both unions stay exported even though nothing imports them: their reader is
 * `scripts/claude/validate-policy-parity.mjs`, which searches this file for the
 * literal text `export type <name> =` and throws when it is missing. Dropping
 * the keyword does not merely hide a symbol, it stops the parity gate.
 *
 * @knipignore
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

// Everything needed to answer an authorization question: the raw layer-1 keys
// and the capabilities the backend resolved from them. `SchoolMembership` and
// `SchoolMembershipDetail` both satisfy it structurally.
export interface SchoolPolicy {
    permissions: WorkPermissions;
    capabilities: Capabilities;
    modules: SchoolModule[];
}

// SHELL-01: the backend sends only the modules this membership reaches, so
// presence is the whole question, the client never re-decides it.

export function hasCapability(
    capabilities: Capabilities,
    capability: CapabilityName,
): boolean {
    const separatorIndex = capability.indexOf(':');
    const scope = capability.slice(0, separatorIndex);
    const name = capability.slice(separatorIndex + 1);

    // A capability the backend no longer emits reads as denied, never granted.
    if (scope === 'action') return capabilities.actions[name] === true;

    const resolved = capabilities.modules[scope];
    if (!resolved) return false;

    return name === 'manage' ? resolved.manage : resolved.view;
}

export function hasAnyCapability(
    capabilities: Capabilities,
    names: readonly CapabilityName[],
): boolean {
    return names.some((name) => hasCapability(capabilities, name));
}
