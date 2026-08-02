import type { SearchParams } from 'nuqs/server';

import { loadPaginationParams } from '@/lib/pagination';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../../../lib/access';
import { StudentsAreaShell } from '../../../components/StudentsAreaShell';
import { WaitingInstructorQueue } from '../../../components/WaitingInstructorQueue';
import { getSchoolPreferredInstructorQueue } from '../../../lib/api';

export const metadata = privatePageMetadata(
    'Kolejka instruktora',
    'Sprawdzaj kursantów oczekujących na przypisanie do wybranego instruktora.',
);
const PreferredInstructorQueuePage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string; instructoruuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug, instructoruuid } = await params;
    const { limit, offset } = await loadPaginationParams(searchParams);

    const [{ schoolDetails }, queue] = await Promise.all([
        getSchoolAccessOrNotFound(slug, {
            requireCapabilitiesAny: ['students:manage'],
        }),
        getSchoolPreferredInstructorQueue(slug, instructoruuid, {
            limit,
            offset,
        }),
    ]);

    const categoriesLabel = queue.instructor.categories.length
        ? `Kategorie: ${queue.instructor.categories.join(', ')}`
        : 'Brak przypisanych kategorii';
    const statusLabel = queue.instructor.isActive
        ? 'Instruktor aktywny'
        : 'Instruktor nieaktywny';

    return (
        <StudentsAreaShell schoolDetails={schoolDetails}>
            <div className="space-y-1">
                <h2 className="text-lg font-bold">
                    Kolejka: {queue.instructor.name}
                </h2>
                <p className="text-muted-foreground text-sm">
                    Kursanci oczekujący na tego preferowanego instruktora.{' '}
                    {statusLabel}. {categoriesLabel}.
                </p>
            </div>

            <WaitingInstructorQueue
                schoolSlug={slug}
                students={queue.items}
                totalCount={queue.totalCount}
                withPreferenceCount={queue.withPreferenceCount}
                withActiveProposalCount={queue.withActiveProposalCount}
                longWaitCount={queue.longWaitCount}
                title={`Kolejka instruktora: ${queue.instructor.name}`}
                description="Lista jest zawężona do kursantów, którzy wybrali tego instruktora jako preferencję."
                backLinkHref={schoolRoutes.studentsWaitingInstructor.format({
                    schoolSlug: slug,
                })}
                backLinkLabel="Cała kolejka"
            />
        </StudentsAreaShell>
    );
};

export default PreferredInstructorQueuePage;
