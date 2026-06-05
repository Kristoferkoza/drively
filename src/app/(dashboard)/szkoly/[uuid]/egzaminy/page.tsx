import { ClipboardCheck } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';

import { getSchoolStudents } from '../kursanci/lib/api';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { ExamDialog } from './components/ExamDialog';
import { ExamsSection } from './components/ExamsSection';
import { ExamsSummaryCards } from './components/ExamsSummaryCards';
import { getSchoolCourseExams } from './lib/api';
import { loadSchoolExamsSearchParams } from './lib/searchParams';

export default async function SchoolExamsPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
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
        requireGroupsAny: ['examView'],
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

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Egzaminy kursantów"
                description="Oznaczaj egzaminy wewnętrzne i śledź ręcznie wpisane terminy oraz wyniki egzaminów WORD."
                icon={ClipboardCheck}
                iconColor="blue"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            >
                {(access.canManageExams || access.canManageStudents) && (
                    <ExamDialog schoolUuid={uuid} students={students.items} />
                )}
            </DashboardHeader>

            <ExamsSummaryCards exams={exams} />
            <ExamsSection
                schoolUuid={uuid}
                exams={exams}
                students={students.items}
                categories={categories}
                canManageExams={
                    access.canManageExams || access.canManageStudents
                }
            />
        </div>
    );
}
