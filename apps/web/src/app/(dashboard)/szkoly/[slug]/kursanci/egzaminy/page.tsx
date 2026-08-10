import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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

    const [exams, students, categories] = await Promise.all([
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
        getSchoolStudents(slug, {
            search: '',
            category: '',
            status: 'ACTIVE',
            instructor: '',
            paymentStatus: '',
            progress: '',
            stage: '',
            receivables: '',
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
                    <ExamDialog schoolSlug={slug} students={students.items} />
                ) : null
            }
        >
            <ExamsSummaryCards exams={exams} />
            <ExamsSection
                schoolSlug={slug}
                exams={exams}
                students={students.items}
                categories={categories}
                canManageExams={canManageExams}
            />
        </StudentsAreaShell>
    );
};

export default SchoolExamsPage;
