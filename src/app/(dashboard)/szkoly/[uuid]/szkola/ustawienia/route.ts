import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrRedirect } from '../../lib/access';
import { getSchoolSettingsTabOptions } from './lib/constants';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ uuid: string }> },
) {
    const { uuid } = await params;
    const access = await getSchoolAccessOrRedirect(uuid, {
        requireGroupsAny: ['schoolSettingsView', 'schoolAvailabilityManage'],
        redirectTo: schoolRoutes.dashboard.format({ schoolUuid: uuid }),
    });
    const [defaultTab] = getSchoolSettingsTabOptions(access.permissions);

    if (!defaultTab)
        redirect(schoolRoutes.dashboard.format({ schoolUuid: uuid }));

    redirect(
        schoolRoutes.settingsTab.format({
            schoolUuid: uuid,
            tab: defaultTab.value,
        }),
    );
}
