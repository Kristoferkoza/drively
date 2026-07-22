import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { StudentsAreaShell } from '../components/StudentsAreaShell';
import { getSchoolStudents } from '../lib/api';
import { ExamDialog } from './components/ExamDialog';
import { ExamsSection } from './components/ExamsSection';
import { ExamsSummaryCards } from './components/ExamsSummaryCards';
import { getSchoolCourseExams } from './lib/api';
import { loadSchoolExamsSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Egzaminy kursantów',
    'Monitoruj egzaminy kursantów, statusy podejść i wyniki szkolenia.',
);
const SchoolExamsPage = async ({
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
        rodzaj,
        typ,
        status,
        od,
        do: scheduledTo,
        sortowanie,
        limit,
        offset,
    } = await loadSchoolExamsSearchParams(searchParams);

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['exams:view'],
    });

    const [exams, students, categories] = await Promise.all([
        getSchoolCourseExams(uuid, {
            search: szukaj,
            category: kategoria,
            examKind: rodzaj,
            examType: typ,
            status,
            scheduledFrom: od,
            scheduledTo,
            sortBy: sortowanie,
            limit,
            offset,
        }),
        getSchoolStudents(uuid, {
            search: '',
            category: '',
            status: 'ACTIVE',
            instructor: '',
            paymentStatus: '',
            progress: '',
            sortBy: 'name-asc',
            limit: 200,
            offset: 0,
        }),
        getLicenseCategories(),
    ]);
    const canManageExams = access.canManageExams || access.canManageStudents;

    return (
        <StudentsAreaShell
            schoolDetails={access.schoolDetails}
            headerActions={
                canManageExams ? (
                    <ExamDialog schoolUuid={uuid} students={students.items} />
                ) : null
            }
        >
            <ExamsSummaryCards exams={exams} />
            <ExamsSection
                schoolUuid={uuid}
                exams={exams}
                students={students.items}
                categories={categories}
                canManageExams={canManageExams}
            />
        </StudentsAreaShell>
    );
};

export default SchoolExamsPage;
