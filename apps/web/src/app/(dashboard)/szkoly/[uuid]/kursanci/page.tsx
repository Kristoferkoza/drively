import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { StudentsAreaShell } from './components/StudentsAreaShell';
import { StudentsList } from './components/StudentsList';
import { StudentsSummaryCards } from './components/StudentsSummaryCards';
import { getSchoolStudents } from './lib/api';
import { loadSchoolStudentsSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Kursanci szkoły',
    'Przeglądaj listę kursantów, ich statusy i najważniejsze informacje o szkoleniu.',
);
const StudentsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const {
        szukaj,
        kategoria,
        status,
        instruktor,
        platnosc,
        postep,
        sortowanie,
        limit,
        offset,
    } = await loadSchoolStudentsSearchParams(searchParams);

    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['students:view'],
    });

    const [students, categories] = await Promise.all([
        getSchoolStudents(uuid, {
            search: szukaj,
            category: kategoria,
            status,
            instructor: instruktor,
            paymentStatus: platnosc,
            progress: postep,
            sortBy: sortowanie,
            limit,
            offset,
        }),
        getLicenseCategories(),
    ]);

    return (
        <StudentsAreaShell schoolDetails={schoolDetails}>
            <StudentsSummaryCards
                students={students.items}
                totalCount={students.totalCount}
            />

            <StudentsList
                schoolUuid={uuid}
                students={students.items}
                totalCount={students.totalCount}
                categories={categories}
            />
        </StudentsAreaShell>
    );
};

export default StudentsPage;
