import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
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
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const {
        szukaj,
        kategoria,
        status,
        instruktor,
        platnosc,
        postep,
        etap,
        naleznosci,
        sortowanie,
        limit,
        offset,
    } = await loadSchoolStudentsSearchParams(searchParams);

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { schoolDetails } = access;

    const [students, summary, categories] = await Promise.all([
        getSchoolStudents(slug, {
            search: szukaj,
            category: kategoria,
            status,
            instructor: instruktor,
            paymentStatus: platnosc,
            progress: postep,
            stage: etap,
            receivables: naleznosci,
            sortBy: sortowanie,
            limit,
            offset,
        }),
        // The tiles answer "what does the whole school look like", not "what
        // does this filter show" (QA-DESIGN-007): a bookmarked or shared
        // `?szukaj=...` link must not read as the school's actual state to
        // whoever opens it next. `students.totalCount` stays filtered, it
        // also drives `StudentsList`'s pagination below.
        getSchoolStudents(slug, { limit: 1, offset: 0 }),
        getLicenseCategories(),
    ]);

    return (
        <StudentsAreaShell schoolDetails={schoolDetails}>
            <StudentsSummaryCards
                totalCount={summary.totalCount}
                activeCount={summary.activeCount}
                withoutInstructorCount={summary.withoutInstructorCount}
                unpaidCount={summary.unpaidCount}
            />

            <StudentsList
                schoolSlug={slug}
                students={students.items}
                totalCount={students.totalCount}
                categories={categories}
            />
        </StudentsAreaShell>
    );
};

export default StudentsPage;
