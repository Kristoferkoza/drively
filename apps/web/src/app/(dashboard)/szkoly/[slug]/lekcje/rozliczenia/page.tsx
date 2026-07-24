import { notFound } from 'next/navigation';

import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessLessonTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api';
import { loadSchoolLessonsSearchParams } from '../lib/searchParams';
import { UpcomingLessons } from '../nadchodzace/components/UpcomingLessons';
import { groupPastLessonsByDay } from '../nadchodzace/lib/utils';

export const metadata = privatePageMetadata(
    'Rozliczenia jazd',
    'Kontroluj rozliczenia lekcji praktycznych, instruktorów i kursantów.',
);
interface LessonSettlementsPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}

const LessonSettlementsPage = async ({
    params,
    searchParams,
}: LessonSettlementsPageProps) => {
    const [{ slug }, pagination] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug);

    if (!canAccessLessonTab(schoolDetails, 'settlements')) {
        notFound();
    }

    const [lessons, schedulingOptions] = await Promise.all([
        getSchoolLessons(slug, {
            status: 'SCHEDULED',
            scope: 'past',
            limit: pagination.limit,
            offset: pagination.offset,
        }),
        getSchoolLessonSchedulingOptions(slug),
    ]);
    const groupedLessons = groupPastLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolSlug={slug}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            emptyMessage="Brak zaległych lekcji do rozliczenia."
            showFilters={false}
            schedulingOptions={schedulingOptions}
        />
    );
};

export default LessonSettlementsPage;
