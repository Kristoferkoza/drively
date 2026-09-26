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
import { WaitingInstructorQueuePagination } from '../components/WaitingInstructorQueuePagination';
import { TheorySessionForm } from './components/TheorySessionForm';
import { TheorySessionList } from './components/TheorySessionList';
import {
    getSchoolTheoryInstructorOptions,
    getSchoolTheorySessions,
} from './lib/api';

export const metadata = privatePageMetadata(
    'Zajęcia teoretyczne',
    'Prowadź harmonogram zajęć teoretycznych szkoły i listy obecności kursantów.',
);

const SchoolTheoryPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const { limit, offset } = await loadPaginationParams(searchParams);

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
    const sessions = await getSchoolTheorySessions(slug, { limit, offset });
    // Fetched only for the role that can see the "Zaplanuj zajęcia" button:
    // the endpoint is gated the same way, so anyone else would just get a
    // 403 turned into an empty list by `query()`.
    const instructorOptions = access.canManageStudents
        ? ((await getSchoolTheoryInstructorOptions(slug)) ?? [])
        : [];

    return (
        <StudentsAreaShell schoolDetails={access.schoolDetails}>
            <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <Heading level={2}>Zajęcia teoretyczne</Heading>
                        <p className="text-muted-foreground text-sm">
                            Terminy, miejsce i godziny zajęć oraz lista
                            obecności każdego spotkania.
                        </p>
                    </div>
                    {access.canManageStudents && (
                        <TheorySessionForm
                            schoolSlug={slug}
                            instructorOptions={instructorOptions}
                            branchChoices={access.schoolDetails.branchChoices}
                        />
                    )}
                </div>

                <TheorySessionList
                    sessions={sessions.items}
                    schoolSlug={slug}
                    scopedToOwnSessions={sessions.scopedToOwnSessions}
                    canManageStudents={access.canManageStudents}
                />
                <WaitingInstructorQueuePagination
                    totalCount={sessions.totalCount}
                />
            </div>
        </StudentsAreaShell>
    );
};

export default SchoolTheoryPage;
