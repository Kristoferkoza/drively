import { Clock } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { loadPaginationParams } from '@/lib/pagination';
import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { WaitingInstructorQueue } from '../components/WaitingInstructorQueue';
import { getSchoolStudentsWaitingInstructor } from '../lib/api';

export default async function WaitingInstructorStudentsPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const { uuid } = await params;
    const { limit, offset } = await loadPaginationParams(searchParams);

    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['studentView'],
    });

    const queue = await getSchoolStudentsWaitingInstructor(uuid, {
        limit,
        offset,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Kolejka do instruktora"
                description="Kursanci, którzy są aktywni, ale nadal nie mają faktycznie przypisanego instruktora."
                icon={Clock}
                iconColor="purple"
                backLinkHref={schoolRoutes.students.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do kursantów"
            />

            <WaitingInstructorQueue
                schoolUuid={uuid}
                students={queue.items}
                totalCount={queue.totalCount}
            />
        </div>
    );
}
