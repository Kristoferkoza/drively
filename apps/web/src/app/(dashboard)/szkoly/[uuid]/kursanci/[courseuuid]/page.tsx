import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { defaultStudentDetailTab } from '../lib/constants';

export const metadata = privatePageMetadata(
    'Karta kursanta',
    'Zobacz pełny profil kursanta, postęp szkolenia, jazdy, dokumenty i płatności.',
);
const StudentDetailsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string; courseuuid: string }>;
}) => {
    const { uuid, courseuuid } = await params;

    redirect(
        schoolRoutes.studentTab.format({
            schoolUuid: uuid,
            courseUuid: courseuuid,
            tab: defaultStudentDetailTab,
        }),
    );
};

export default StudentDetailsPage;
