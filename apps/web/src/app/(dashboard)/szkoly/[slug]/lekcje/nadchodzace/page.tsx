import type { SearchParams } from 'nuqs/server';
import { z } from 'zod';

import { NoticeBox } from '@/components/NoticeBox';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api/school';
import { getUpcomingLessonsEmptyState } from '../../shared/lib/empty-states';
import { loadSchoolLessonsSearchParams } from '../lib/searchParams';
import { UpcomingLessons } from './components/UpcomingLessons';
import { groupUpcomingLessonsByDay } from './lib/utils';

export const metadata = privatePageMetadata(
    'Nadchodzące jazdy',
    'Sprawdzaj najbliższe lekcje praktyczne i przygotuj zespół do realizacji grafiku.',
);
interface UpcomingLessonsPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}

const UpcomingLessonsPage = async ({
    params,
    searchParams,
}: UpcomingLessonsPageProps) => {
    const [{ slug }, filters] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    // A hand-edited address must not turn the list into a refusal.
    const vehicleUuid = z.uuid().safeParse(filters.pojazd).data;
    const instructorUuid = z.uuid().safeParse(filters.instruktor).data;
    const [lessons, schedulingOptions, categories] = await Promise.all([
        getSchoolLessons(slug, {
            status: 'SCHEDULED',
            scope: 'upcoming',
            search: filters.szukaj,
            term: filters.termin,
            category: filters.kategoria,
            vehicleUuid,
            instructorUuid,
            limit: filters.limit,
            offset: filters.offset,
        }),
        getSchoolLessonSchedulingOptions(slug),
        getLicenseCategories(),
    ]);
    const groupedLessons = groupUpcomingLessonsByDay(lessons.items);
    // The layout above has resolved the same access; `cache` reuses it.
    const access = await getSchoolAccessOrForbidden(slug);
    const empty = isSchoolAreaDenied(access)
        ? null
        : getUpcomingLessonsEmptyState(access, slug);

    return (
        <>
            {vehicleUuid && (
                <NoticeBox
                    title="Pokazujesz jazdy jednego pojazdu."
                    actionText="Pokaż wszystkie"
                    actionHref={schoolRoutes.lessonTab.format({
                        schoolSlug: slug,
                        tab: 'nadchodzace',
                    })}
                />
            )}
            <UpcomingLessons
                schoolSlug={slug}
                groupedLessons={groupedLessons}
                totalCount={lessons.totalCount}
                schedulingOptions={schedulingOptions}
                instructors={schedulingOptions?.instructors}
                categories={categories}
                emptyMessage={empty?.description}
                emptyAction={empty?.action}
                hasActiveFilters={Boolean(
                    filters.szukaj ||
                    filters.termin ||
                    filters.kategoria ||
                    vehicleUuid ||
                    instructorUuid,
                )}
            />
        </>
    );
};

export default UpcomingLessonsPage;
