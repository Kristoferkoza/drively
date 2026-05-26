import { redirect } from 'next/navigation';

import { getSchoolAccessOrRedirect } from '../lib/access';
import { getSchoolSettingsTabOptions } from './lib/constants';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ uuid: string }> },
) {
    const { uuid } = await params;
    const access = await getSchoolAccessOrRedirect(uuid, {
        requireGroupsAny: ['schoolSettingsView', 'schoolAvailabilityManage'],
        redirectTo: `/szkoly/${uuid}`,
    });
    const [defaultTab] = getSchoolSettingsTabOptions(access.permissions);

    if (!defaultTab) redirect(`/szkoly/${uuid}`);

    redirect(`/szkoly/${uuid}/ustawienia/${defaultTab.value}`);
}
