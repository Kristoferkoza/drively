import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { isStudentDetailTabValue } from '../../lib/constants';
import { StudentDetailsPageContent } from '../StudentDetailsPageContent';

export const metadata = privatePageMetadata(
    'Szczegóły kursanta',
    'Otwórz wybraną kartę kursanta i sprawdzaj jego postęp, dokumenty oraz historię kursu.',
);
const StudentDetailsTabPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string; courseuuid: string; tab: string }>;
    searchParams: Promise<{ planuj?: string }>;
}) => {
    const { slug, courseuuid, tab } = await params;
    const { planuj } = await searchParams;

    if (!isStudentDetailTabValue(tab)) notFound();

    return (
        <StudentDetailsPageContent
            slug={slug}
            courseuuid={courseuuid}
            activeTab={tab}
            openSchedulingOnMount={planuj === '1'}
        />
    );
};

export default StudentDetailsTabPage;
