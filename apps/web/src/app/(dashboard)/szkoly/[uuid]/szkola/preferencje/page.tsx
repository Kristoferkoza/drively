import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolPreferencesSettingsForm } from '../components/settings/SchoolPreferencesSettingsForm';
import { getSchoolSettings } from '../lib/settings/api';

export const metadata = privatePageMetadata(
    'Preferencje szkoły',
    'Dostosuj ustawienia pracy szkoły i domyślne preferencje obsługi kursantów.',
);
const SchoolPreferencesPage = async ({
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
                    <h2 className="text-lg font-bold">Preferencje</h2>
                    <p className="text-muted-foreground text-sm">
                        Ustaw zachowanie profilu szkoły i domyślne decyzje
                        widoczne w panelu administracyjnym.
                    </p>
                </div>

                <SchoolPreferencesSettingsForm
                    schoolUuid={uuid}
                    preferences={settings.preferences}
                    canEdit={access.canEditSchoolSettings}
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolPreferencesPage;
