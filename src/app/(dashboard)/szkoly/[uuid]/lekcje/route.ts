import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrRedirect } from '../lib/access';
import { tabOptions } from './lib/constants';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ uuid: string }> },
) {
    const { uuid } = await params;
    const defaultTabValue = tabOptions[0].value;

    await getSchoolAccessOrRedirect(uuid, {
        requireGroupsAny: ['lessonView'],
        redirectTo: schoolRoutes.dashboard.format({ schoolUuid: uuid }),
    });

    redirect(
        schoolRoutes.lessonTab.format({
            schoolUuid: uuid,
            tab: defaultTabValue,
        }),
    );
}
