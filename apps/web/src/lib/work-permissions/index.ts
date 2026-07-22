export {
    PERMISSION_KEYS,
    PERMISSION_AREAS,
    getEnabledPermissionAreas,
} from './constants';
export {
    type Capabilities,
    type WorkPermissions,
    capabilitiesSchema,
    workPermissionsSchema,
} from './schemas';
export {
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
} from './presets';
export {
    type CapabilityName,
    type SchoolPolicy,
    hasAllPermissions,
    hasAnyCapability,
    hasAnyPermission,
    hasCapability,
    toSchoolPolicy,
} from './access';
export {
    type PermissionKey,
    getPermissionIcon,
    getPermissionLabel,
    hasPermission,
} from './utils';
