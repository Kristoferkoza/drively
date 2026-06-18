import { notFound } from 'next/navigation';

import { isStudentDetailTabValue } from '../../lib/constants';
import { StudentDetailsPageContent } from '../StudentDetailsPageContent';

export default async function StudentDetailsTabPage({
    params,
}: {
    params: Promise<{ uuid: string; courseuuid: string; tab: string }>;
}) {
    const { uuid, courseuuid, tab } = await params;

    if (!isStudentDetailTabValue(tab)) notFound();

    return (
        <StudentDetailsPageContent
            uuid={uuid}
            courseuuid={courseuuid}
            activeTab={tab}
        />
    );
}
