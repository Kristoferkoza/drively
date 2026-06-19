import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../../lib/access';
import { SchoolOrganizationSettingsForm } from '../components/SchoolOrganizationSettingsForm';
import { getSchoolSettings } from '../lib/api';

export default async function SchoolOrganizationPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['schoolSettingsView'],
    });
    const settings = await getSchoolSettings(uuid);
    if (!settings) notFound();

    return (
        <SchoolOrganizationSettingsForm
            schoolUuid={uuid}
            organization={settings.organization}
            canEdit={access.canEditSchoolSettings}
        />
    );
}
