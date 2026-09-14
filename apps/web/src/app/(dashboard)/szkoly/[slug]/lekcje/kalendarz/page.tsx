import { notFound } from 'next/navigation';

import {
    formatScheduleCalendarDateParam,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';

import { lessonCalendarPatternLegend } from '@/lib/lesson/calendar-pattern';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';
import { formatCountPl } from '@/utils/pluralize-pl';

import { InstructorCalendarToolbar } from '../../calendar/components/InstructorCalendarToolbar';
import { InstructorScheduleCalendar } from '../../calendar/components/InstructorScheduleCalendar';
import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import {
    getMyInstructorAvailability,
    getSchoolCalendarRange,
    getSchoolLessonSchedulingOptions,
} from '../../lib/api';
import { withSchoolScheduleCalendarVisualRoles } from '../../lib/calendar-visual-role';
import type { SchoolCalendarEvent } from '../../lib/schemas/calendar';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';

export const metadata = privatePageMetadata(
    'Kalendarz jazd',
    'Planuj lekcje praktyczne, rezerwacje i dostępność instruktorów w kalendarzu szkoły.',
);
interface LessonCalendarSearchParams {
    dzien?: string | string[];
    instruktor?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

interface LessonCalendarPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<LessonCalendarSearchParams>;
}

const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

const lessonCalendarEventTypes = new Set<SchoolCalendarEvent['type']>([
    'lesson',
    'bookable_slot',
    'availability_segment',
]);

const lessonCalendarLegendTypes = new Set([
    'lesson',
    'bookable_slot',
    'availability_segment',
]);

const getDefaultInstructorUuid = (
    calendarInstructors: readonly { uuid: string; isCurrentUser: boolean }[],
    selectedInstructorUuid?: string,
): string | undefined =>
    selectedInstructorUuid ??
    calendarInstructors.find((instructor) => instructor.isCurrentUser)?.uuid ??
    calendarInstructors[0]?.uuid;

const getInstructorCalendarEvents = (
    events: readonly SchoolCalendarEvent[],
    instructorUuid?: string,
): SchoolCalendarEvent[] =>
    events.filter(
        (event) =>
            lessonCalendarEventTypes.has(event.type) &&
            (!instructorUuid ||
                event.instructorUuid === instructorUuid ||
                event.instructorUuid === null),
    );

const LessonCalendarPage = async ({
    params,
    searchParams,
}: LessonCalendarPageProps) => {
    const { slug } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['lessons:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const requestedInstructorUuid = getSearchParam(
        resolvedSearchParams.instruktor,
    );
    const selectedDay = parseScheduleCalendarDate(
        getSearchParam(resolvedSearchParams.dzien),
    );
    const selectedDate = formatScheduleCalendarDateParam(selectedDay);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    if (!weekStart || !weekEnd) notFound();

    const canManageBookableSlots =
        access.permissions.canManageAvailability || access.canTeachLessons;
    const canProposeLessons = access.canManageLessons || access.canTeachLessons;
    const [calendar, lessonSchedulingOptions] = await Promise.all([
        getSchoolCalendarRange(slug, {
            dateFrom: formatScheduleCalendarDateParam(weekStart),
            dateTo: formatScheduleCalendarDateParam(weekEnd),
            instructorUuid: requestedInstructorUuid,
        }),
        canProposeLessons
            ? getSchoolLessonSchedulingOptions(slug)
            : Promise.resolve(null),
    ]);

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

    const selectedInstructorUuid = getDefaultInstructorUuid(
        calendar.instructors,
        requestedInstructorUuid,
    );
    const selfScoped =
        calendar.instructors.find(
            (instructor) => instructor.uuid === selectedInstructorUuid,
        )?.isCurrentUser === true;
    const ownAvailability = selfScoped
        ? await getMyInstructorAvailability(slug)
        : null;
    const events = withSchoolScheduleCalendarVisualRoles(
        getInstructorCalendarEvents(calendar.events, selectedInstructorUuid),
    );
    const legend = [
        ...calendar.legend.filter((item) =>
            lessonCalendarLegendTypes.has(item.type),
        ),
        ...lessonCalendarPatternLegend,
    ];
    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold">
                            Kalendarz instruktora
                        </h2>
                        <Badge variant="pending">{calendar.timezone}</Badge>
                    </div>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Ten widok pokazuje lekcje, propozycje, dostępność,
                        niedostępności oraz sloty rezerwacyjne wybranego
                        instruktora. Zakres dat zmienisz bezpośrednio w nagłówku
                        kalendarza.
                    </p>
                </div>
                <p className="text-muted-foreground text-sm md:text-right">
                    {formatCountPl(events.length, {
                        one: 'wpis',
                        few: 'wpisy',
                        many: 'wpisów',
                    })}{' '}
                    w wybranym tygodniu
                </p>
            </div>

            <InstructorCalendarToolbar
                schoolSlug={slug}
                selectedInstructorUuid={selectedInstructorUuid}
                selectedDateFrom={formatScheduleCalendarDateParam(weekStart)}
                selectedDateTo={formatScheduleCalendarDateParam(weekEnd)}
                instructors={calendar.instructors}
                calendarEvents={events}
                canManageBookableSlots={canManageBookableSlots}
            />

            <InstructorScheduleCalendar
                schoolSlug={slug}
                selectedDay={selectedDay}
                weekDays={weekDays}
                selectedDate={selectedDate}
                events={events}
                legend={legend}
                canManageBookableSlots={canManageBookableSlots}
                selectedInstructorUuid={selectedInstructorUuid}
                instructors={calendar.instructors}
                lessonSchedulingOptions={lessonSchedulingOptions}
                emptyTitle="Brak wpisów tego dnia"
                emptyDescription="Wybrany instruktor nie ma jeszcze lekcji, slotów ani wyjątków dostępności w tym dniu."
                selfScoped={selfScoped}
                weeklyAvailability={ownAvailability?.weeklyAvailability ?? null}
                dateExceptions={ownAvailability?.dateExceptions ?? []}
            />
        </div>
    );
};

export default LessonCalendarPage;
