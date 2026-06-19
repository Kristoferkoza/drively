import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrRedirect } from '../lib/access';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ uuid: string }> },
) {
    const { uuid } = await params;

    await getSchoolAccessOrRedirect(uuid, {
        requireGroupsAny: ['lessonView'],
        redirectTo: schoolRoutes.dashboard.format({ schoolUuid: uuid }),
    });

    redirect(
        schoolRoutes.lessonTab.format({
            schoolUuid: uuid,
            tab: 'nadchodzace',
        }),
    );
}
