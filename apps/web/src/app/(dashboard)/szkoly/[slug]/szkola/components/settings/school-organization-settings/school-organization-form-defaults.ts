import type { SchoolSettingsOrganization } from '../../../lib/settings/schemas';

export const getSchoolOrganizationDefaultValues = (
    schoolSlug: string,
    organization: SchoolSettingsOrganization,
) => ({
    schoolSlug,
    section: 'organization' as const,
    registryNumber: organization.registryNumber,
    registryAuthority: organization.registryAuthority,
});
