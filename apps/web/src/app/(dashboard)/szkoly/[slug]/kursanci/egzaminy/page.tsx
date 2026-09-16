import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { StudentsAreaShell } from '../components/StudentsAreaShell';
import { ExamDialog } from './components/ExamDialog';
import { ExamsSection } from './components/ExamsSection';
import { ExamsSummaryCards } from './components/ExamsSummaryCards';
import {
    getSchoolCourseExamExaminerOptions,
    getSchoolCourseExamStudentOptions,
    getSchoolCourseExams,
} from './lib/api';
import { loadSchoolExamsSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Egzaminy kursantów',
    'Monitoruj egzaminy kursantów, statusy podejść i wyniki szkolenia.',
);
const SchoolExamsPage = async ({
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
        rodzaj,
        typ,
        status,
        od,
        do: scheduledTo,
        sortowanie,
        limit,
        offset,
    } = await loadSchoolExamsSearchParams(searchParams);

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['exams:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const canManageExams = access.canManageExams || access.canManageStudents;

    const [exams, students, categories, examinerOptions] = await Promise.all([
        getSchoolCourseExams(slug, {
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
        // The picker's own endpoint: every active learner in the member's
        // reach, because a page of the roster hid everyone past its size.
        canManageExams ? getSchoolCourseExamStudentOptions(slug) : [],
        getLicenseCategories(),
        // The picker's own endpoint requires `exams:manage`, so a viewer who
        // can only see the list would 403 on an unconditional call.
        canManageExams ? getSchoolCourseExamExaminerOptions(slug) : [],
    ]);

    return (
        <StudentsAreaShell
            schoolDetails={access.schoolDetails}
            headerActions={
                canManageExams ? (
                    <ExamDialog
                        schoolSlug={slug}
                        students={students}
                        examinerOptions={examinerOptions}
                    />
                ) : null
            }
        >
            <ExamsSummaryCards exams={exams} />
            <ExamsSection
                schoolSlug={slug}
                exams={exams}
                students={students}
                examinerOptions={examinerOptions}
                categories={categories}
                canManageExams={canManageExams}
                // Sorting is not on this list: it reorders rows, it never
                // removes one, so an empty list can never be its fault.
                filtered={Boolean(
                    szukaj ||
                    kategoria ||
                    rodzaj ||
                    typ ||
                    status ||
                    od ||
                    scheduledTo,
                )}
            />
        </StudentsAreaShell>
    );
};

export default SchoolExamsPage;
