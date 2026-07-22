import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolDataSettingsForm } from '../components/settings/SchoolDataSettingsForm';
import { SchoolMediaSettingsSection } from '../components/settings/SchoolMediaSettingsSection';
import { getSchoolSettings } from '../lib/settings/api';

export const metadata = privatePageMetadata(
    'Dane szkoły',
    'Aktualizuj podstawowe dane szkoły jazdy widoczne w panelu i ofercie.',
);
const SchoolDataPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['settings:view'],
    });
    const settings = await getSchoolSettings(uuid);
    if (!settings) notFound();

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            policy={toSchoolPolicy(access.schoolDetails)}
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
};

export default SchoolDataPage;
