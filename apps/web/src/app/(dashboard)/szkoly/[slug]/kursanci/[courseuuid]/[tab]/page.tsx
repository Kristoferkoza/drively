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
}: {
    params: Promise<{ slug: string; courseuuid: string; tab: string }>;
}) => {
    const { slug, courseuuid, tab } = await params;

    if (!isStudentDetailTabValue(tab)) notFound();

    return (
        <StudentDetailsPageContent
            slug={slug}
            courseuuid={courseuuid}
            activeTab={tab}
        />
    );
};

export default StudentDetailsTabPage;
