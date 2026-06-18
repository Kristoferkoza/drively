import Link from 'next/link';

import { Clock, Users } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { StudentsList } from './components/StudentsList';
import { StudentsSummaryCards } from './components/StudentsSummaryCards';
import { getSchoolStudents } from './lib/api';
import { loadSchoolStudentsSearchParams } from './lib/searchParams';

export default async function StudentsPage({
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
        status,
        instruktor,
        platnosc,
        postep,
        sortowanie,
        limit,
        offset,
    } = await loadSchoolStudentsSearchParams(searchParams);

    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['studentView'],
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
        <div className="space-y-6">
            <DashboardHeader
                title="Kursanci"
                icon={Users}
                iconColor="purple"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            >
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={schoolRoutes.studentsWaitingInstructor.format({
                            schoolUuid: uuid,
                        })}
                    >
                        <Clock className="size-4" aria-hidden="true" />
                        Kolejka do instruktora
                    </Link>
                </Button>
            </DashboardHeader>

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
        </div>
    );
}
