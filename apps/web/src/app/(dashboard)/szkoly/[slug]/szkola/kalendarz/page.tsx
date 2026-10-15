import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';
import { getScheduleCalendarWeek } from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { appendQueryString, schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';
import { isForbidden } from '@/server';
import { firstSearchParam } from '@/utils/first-search-param';
import { formatCountPl } from '@/utils/pluralize-pl';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { getSchoolCalendarRange } from '../../lib/api/school';
import {
    isSchoolAvailabilityEvent,
    withSchoolScheduleCalendarVisualRoles,
} from '../../lib/calendar-visual-role';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessLessonTab } from '../../shared/lib/school-area-navigation';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolAvailabilityCalendar } from './components/SchoolAvailabilityCalendar';

export const metadata = privatePageMetadata(
    'Kalendarz szkoły',
    'Sprawdzaj zamknięcia szkoły i jej dodatkowe terminy pracy.',
);
interface SchoolCalendarSearchParams {
    dzien?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

interface SchoolCalendarPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SchoolCalendarSearchParams>;
}

const schoolLegendTypes = new Set(['availability_segment']);

const SchoolCalendarPage = async ({
    params,
    searchParams,
}: SchoolCalendarPageProps) => {
    const { slug } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireAny: ['canManageAvailability'],
        denyAs: 'section:school-calendar',
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const { selectedDay, selectedDate, weekDays, range } =
        getScheduleCalendarWeek(firstSearchParam(resolvedSearchParams.dzien));

    const calendar = await getSchoolCalendarRange(slug, range);

    // A reader whose access reaches no instructor's calendar is refused, not
    // shown an absence: the backend says so and the page says which access is
    // missing, instead of the "not found" both used to collapse into.
    if (isForbidden(calendar)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="section:lesson-calendar"
            />
        );
    }
    if (!calendar) notFound();

    const schoolEvents = withSchoolScheduleCalendarVisualRoles(
        calendar.events.filter(isSchoolAvailabilityEvent),
    );
    // The backend names this entry for every calendar; here it can only be a closure or an extra day.
    const schoolLegend = calendar.legend
        .filter((item) => schoolLegendTypes.has(item.type))
        .map((item) => ({ ...item, label: 'Zamknięcia i dodatkowe terminy' }));
    const policy = toSchoolPolicy(access.schoolDetails);
    return (
        <SchoolProfileAreaShell schoolSlug={slug} policy={policy}>
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <Heading level={2}>Kalendarz szkoły</Heading>
                            <Badge variant="pending">{calendar.timezone}</Badge>
                        </div>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            Ten widok pokazuje dni i zakresy, w których szkoła
                            jest wyjątkowo niedostępna (zamknięcia) albo
                            wyjątkowo dostępna poza stałym grafikiem. Stałe
                            godziny pracy ustawisz w zakładce{' '}
                            {'„Godziny pracy".'}
                        </p>
                    </div>
                    <div className="flex flex-col items-start gap-2 md:items-end">
                        <p className="text-muted-foreground text-sm md:text-right">
                            {schoolEvents.length > 0
                                ? `${formatCountPl(schoolEvents.length, {
                                      one: 'wpis',
                                      few: 'wpisy',
                                      many: 'wpisów',
                                  })} w wybranym tygodniu`
                                : 'Brak wyjątków w tym tygodniu'}
                        </p>
                        {/* Lessons never show here, so the same week opens where they do. */}
                        {canAccessLessonTab(policy, 'calendar') && (
                            <Button asChild variant="outline" size="sm">
                                <Link
                                    href={appendQueryString(
                                        schoolRoutes.lessonCalendar.format({
                                            schoolSlug: slug,
                                        }),
                                        new URLSearchParams({
                                            dzien: selectedDate,
                                        }),
                                    )}
                                >
                                    Kalendarz jazd
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                <SchoolAvailabilityCalendar
                    schoolSlug={slug}
                    selectedDay={selectedDay}
                    weekDays={weekDays}
                    selectedDate={selectedDate}
                    events={schoolEvents}
                    legend={schoolLegend}
                    emptyTitle="Brak wyjątków tego dnia"
                    emptyDescription="W wybranym dniu nie ma zamknięć ani dodatkowych terminów szkoły."
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolCalendarPage;
