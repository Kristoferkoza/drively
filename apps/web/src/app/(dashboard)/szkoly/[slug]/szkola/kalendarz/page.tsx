import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';
import {
    ScheduleCalendar,
    formatScheduleCalendarDateParam,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';
import { isForbidden } from '@/server';
import { formatCountPl } from '@/utils/pluralize-pl';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { getSchoolCalendarRange } from '../../lib/api/school';
import { withSchoolScheduleCalendarVisualRoles } from '../../lib/calendar-visual-role';
import type { SchoolCalendarEvent } from '../../lib/schemas/calendar';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';

export const metadata = privatePageMetadata(
    'Kalendarz szkoły',
    'Sprawdzaj wydarzenia szkoły, lekcje i dostępność w jednym kalendarzu.',
);
interface SchoolCalendarSearchParams {
    dzien?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

interface SchoolCalendarPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SchoolCalendarSearchParams>;
}

const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

const schoolLegendTypes = new Set(['availability_segment']);

// `instructorUuid: null` is how `availability_segment` marks a school-scoped
// range, since the unified type no longer carries that distinction itself.
const isSchoolLevelEvent = (event: SchoolCalendarEvent): boolean =>
    event.type === 'availability_segment' && event.instructorUuid === null;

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

    const selectedDay = parseScheduleCalendarDate(
        getSearchParam(resolvedSearchParams.dzien),
    );
    const selectedDate = formatScheduleCalendarDateParam(selectedDay);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    if (!weekStart || !weekEnd) notFound();

    const calendar = await getSchoolCalendarRange(slug, {
        dateFrom: formatScheduleCalendarDateParam(weekStart),
        dateTo: formatScheduleCalendarDateParam(weekEnd),
    });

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
        calendar.events.filter(isSchoolLevelEvent),
    );
    const schoolLegend = calendar.legend.filter((item) =>
        schoolLegendTypes.has(item.type),
    );
    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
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
                    <p className="text-muted-foreground text-sm md:text-right">
                        {formatCountPl(schoolEvents.length, {
                            one: 'wpis',
                            few: 'wpisy',
                            many: 'wpisów',
                        })}{' '}
                        w wybranym tygodniu
                    </p>
                </div>

                <ScheduleCalendar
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
