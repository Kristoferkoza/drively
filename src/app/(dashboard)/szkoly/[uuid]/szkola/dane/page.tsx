import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolDataSettingsForm } from '../components/settings/SchoolDataSettingsForm';
import { SchoolMediaSettingsSection } from '../components/settings/SchoolMediaSettingsSection';
import { getSchoolSettings } from '../lib/settings/api';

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
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            permissions={access.permissions}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Dane szkoły</h2>
                    <p className="text-muted-foreground text-sm">
                        Edytuj podstawowe dane publicznego profilu szkoły,
                        adres, kontakt i widoczność oferty.
                    </p>
                </div>

                <SchoolMediaSettingsSection
                    schoolUuid={uuid}
                    settings={settings.data}
                    canEdit={access.canEditSchoolSettings}
                />

                <SchoolDataSettingsForm
                    schoolUuid={uuid}
                    settings={settings.data}
                    canEdit={access.canEditSchoolSettings}
                />
            </div>
        </SchoolProfileAreaShell>
    );
}
