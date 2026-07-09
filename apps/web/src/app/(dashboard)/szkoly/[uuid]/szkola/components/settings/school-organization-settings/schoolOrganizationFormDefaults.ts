import type { SchoolSettingsOrganization } from '../../../lib/settings/schemas';

export const getSchoolOrganizationDefaultValues = (
    schoolUuid: string,
    organization: SchoolSettingsOrganization,
) => ({
    schoolUuid,
    section: 'organization' as const,
    registryNumber: organization.registryNumber,
    registryAuthority: organization.registryAuthority,
});
