import { getSchoolAccessOrNotFound } from '../../lib/access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolSettingsTabs } from './SchoolSettingsTabs';
import { getSchoolSettingsTabValues } from './lib/constants';

export default async function SchoolSettingsLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['schoolSettingsView', 'schoolAvailabilityManage'],
    });
    const tabValues = getSchoolSettingsTabValues(access.permissions);

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            permissions={access.permissions}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Ustawienia szkoły</h2>
                    <p className="text-muted-foreground text-sm">
                        Zarządzaj danymi, organizacją, godzinami pracy i
                        preferencjami szkoły.
                    </p>
                </div>

                <SchoolSettingsTabs tabValues={tabValues}>
                    {children}
                </SchoolSettingsTabs>
            </div>
        </SchoolProfileAreaShell>
    );
}
