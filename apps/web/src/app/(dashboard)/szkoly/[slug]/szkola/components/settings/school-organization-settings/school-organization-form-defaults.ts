import type { SchoolSettingsOrganization } from '../../../lib/settings/schemas';

export const getSchoolOrganizationDefaultValues = (
    schoolSlug: string,
    organization: SchoolSettingsOrganization,
) => ({
    schoolSlug,
    registryNumber: organization.registryNumber,
    registryAuthority: organization.registryAuthority,
});
