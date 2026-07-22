import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolOrganizationSettingsForm } from '../components/settings/SchoolOrganizationSettingsForm';
import { getSchoolSettings } from '../lib/settings/api';

export const metadata = privatePageMetadata(
    'Organizacja szkoły',
    'Konfiguruj strukturę, ustawienia organizacyjne i zasady działania szkoły.',
);
const SchoolOrganizationPage = async ({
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
                    <h2 className="text-lg font-bold">Organizacja</h2>
                    <p className="text-muted-foreground text-sm">
                        Uzupełnij dane rejestrowe i organizacyjne potrzebne do
                        prowadzenia szkoły w Drively.
                    </p>
                </div>

                <SchoolOrganizationSettingsForm
                    schoolUuid={uuid}
                    organization={settings.organization}
                    canEdit={access.canEditSchoolSettings}
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolOrganizationPage;
