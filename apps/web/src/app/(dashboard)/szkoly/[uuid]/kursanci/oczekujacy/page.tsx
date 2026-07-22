import type { SearchParams } from 'nuqs/server';

import { loadPaginationParams } from '@/lib/pagination';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { StudentsAreaShell } from '../components/StudentsAreaShell';
import { WaitingInstructorQueue } from '../components/WaitingInstructorQueue';
import { getSchoolStudentsWaitingInstructor } from '../lib/api';

export const metadata = privatePageMetadata(
    'Oczekujący kursanci',
    'Obsługuj kursantów czekających na przypisanie instruktora lub dalsze działania szkoły.',
);
const WaitingInstructorStudentsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const { limit, offset } = await loadPaginationParams(searchParams);

    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['students:manage'],
    });

    const queue = await getSchoolStudentsWaitingInstructor(uuid, {
        limit,
        offset,
    });

    return (
        <StudentsAreaShell schoolDetails={schoolDetails}>
            <div className="space-y-1">
                <h2 className="text-lg font-bold">Kolejka do instruktora</h2>
                <p className="text-muted-foreground text-sm">
                    Kursanci, którzy są aktywni, ale nadal nie mają faktycznie
                    przypisanego instruktora.
                </p>
            </div>

            <WaitingInstructorQueue
                schoolUuid={uuid}
                students={queue.items}
                totalCount={queue.totalCount}
            />
        </StudentsAreaShell>
    );
};

export default WaitingInstructorStudentsPage;
