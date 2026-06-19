import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../../lib/access';
import { SchoolPreferencesSettingsForm } from '../components/SchoolPreferencesSettingsForm';
import { getSchoolSettings } from '../lib/api';

export default async function SchoolPreferencesPage({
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
        <SchoolPreferencesSettingsForm
            schoolUuid={uuid}
            preferences={settings.preferences}
            canEdit={access.canEditSchoolSettings}
        />
    );
}
