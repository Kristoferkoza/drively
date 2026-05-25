import { redirect } from 'next/navigation';

import { getSchoolAccessOrRedirect } from '../lib/access';
import { tabOptions } from './lib/constants';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ uuid: string }> },
) {
    const { uuid } = await params;
    const defaultTabValue = tabOptions[0].value;

    await getSchoolAccessOrRedirect(uuid, {
        requireGroupsAny: ['schoolSettingsView'],
        redirectTo: `/szkoly/${uuid}`,
    });

    redirect(`/szkoly/${uuid}/ustawienia/${defaultTabValue}`);
}
