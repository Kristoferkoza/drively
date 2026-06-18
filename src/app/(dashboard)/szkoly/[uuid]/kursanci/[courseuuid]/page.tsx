import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';

import { defaultStudentDetailTab } from '../lib/constants';

export default async function StudentDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string; courseuuid: string }>;
}) {
    const { uuid, courseuuid } = await params;

    redirect(
        schoolRoutes.studentTab.format({
            schoolUuid: uuid,
            courseUuid: courseuuid,
            tab: defaultStudentDetailTab,
        }),
    );
}
