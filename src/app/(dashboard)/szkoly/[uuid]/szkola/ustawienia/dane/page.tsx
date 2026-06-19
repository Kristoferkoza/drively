import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../../lib/access';
import { SchoolDataSettingsForm } from '../components/SchoolDataSettingsForm';
import { getSchoolSettings } from '../lib/api';

export default async function SchoolDataPage({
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
        <SchoolDataSettingsForm
            schoolUuid={uuid}
            settings={settings.data}
            canEdit={access.canEditSchoolSettings}
        />
    );
}
