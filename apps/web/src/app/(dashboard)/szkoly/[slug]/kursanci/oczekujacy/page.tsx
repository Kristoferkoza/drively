import type { SearchParams } from 'nuqs/server';

import { Heading } from '@/components/Heading';

import { loadPaginationParams } from '@/lib/pagination';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { StudentsAreaShell } from '../components/StudentsAreaShell';
import { WaitingInstructorQueue } from '../components/WaitingInstructorQueue';
import { getSchoolStudentsWaitingInstructor } from '../lib/api/students';

export const metadata = privatePageMetadata(
    'Oczekujący kursanci',
    'Obsługuj kursantów czekających na przypisanie instruktora lub dalsze działania szkoły.',
);
const WaitingInstructorStudentsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const { limit, offset } = await loadPaginationParams(searchParams);

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:manage'],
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

    const queue = await getSchoolStudentsWaitingInstructor(slug, {
        limit,
        offset,
    });

    return (
        <StudentsAreaShell schoolDetails={schoolDetails}>
            <div className="space-y-1">
                <Heading level={2}>Kolejka do instruktora</Heading>
                <p className="text-muted-foreground text-sm">
                    Kursanci, którzy są aktywni, ale nadal nie mają faktycznie
                    przypisanego instruktora.
                </p>
            </div>

            <WaitingInstructorQueue
                schoolSlug={slug}
                students={queue.items}
                totalCount={queue.totalCount}
                withPreferenceCount={queue.withPreferenceCount}
                withActiveProposalCount={queue.withActiveProposalCount}
                longWaitCount={queue.longWaitCount}
            />
        </StudentsAreaShell>
    );
};

export default WaitingInstructorStudentsPage;
