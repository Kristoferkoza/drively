import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';
import { getScheduleCalendarWeek } from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';

import { toLessonCalendarLegend } from '@/lib/calendar/event-adapter';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';
import { firstSearchParam } from '@/utils/first-search-param';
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
} from '../../lib/api/school';
import {
    schoolCalendarLegendTones,
    withSchoolScheduleCalendarVisualRoles,
} from '../../lib/calendar-visual-role';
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
    const [{ slug }, resolvedSearchParams] = await Promise.all([
        params,
        searchParams,
    ]);
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['lessons:view'],
    });
    // The lessons layout renders the named refusal for every tab; this only narrows.
    if (isSchoolAreaDenied(access)) return null;

    const requestedInstructorUuid = firstSearchParam(
        resolvedSearchParams.instruktor,
    );
    const { selectedDay, selectedDate, weekDays, range } =
        getScheduleCalendarWeek(firstSearchParam(resolvedSearchParams.dzien));

    const canProposeLessons = access.canManageLessons || access.canTeachLessons;
    const [calendar, lessonSchedulingOptions] = await Promise.all([
        getSchoolCalendarRange(slug, {
            ...range,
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
    const selectedInstructor = calendar.instructors.find(
        (instructor) => instructor.uuid === selectedInstructorUuid,
    );
    const selfScoped = selectedInstructor?.isCurrentUser === true;
    const canManageBookableSlots = selectedInstructor?.canManageSlots === true;
    const ownAvailability = selfScoped
        ? await getMyInstructorAvailability(slug)
        : null;
    const events = withSchoolScheduleCalendarVisualRoles(
        getInstructorCalendarEvents(calendar.events, selectedInstructorUuid),
    );
    const legend = toLessonCalendarLegend(
        calendar.legend.filter((item) =>
            lessonCalendarLegendTypes.has(item.type),
        ),
        schoolCalendarLegendTones,
    );
    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <Heading level={2}>Kalendarz instruktora</Heading>
                        <Badge variant="pending">{calendar.timezone}</Badge>
                    </div>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Ten widok pokazuje lekcje, propozycje, dostępność,
                        niedostępności oraz wolne terminy wybranego instruktora.
                        Zakres dat zmienisz bezpośrednio w nagłówku kalendarza.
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
                selectedDateFrom={range.dateFrom}
                selectedDateTo={range.dateTo}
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
                canManageSchoolAvailability={
                    access.permissions.canManageAvailability
                }
                selectedInstructorUuid={selectedInstructorUuid}
                instructors={calendar.instructors}
                lessonSchedulingOptions={lessonSchedulingOptions}
                emptyTitle="Brak wpisów tego dnia"
                emptyDescription="Wybrany instruktor nie ma jeszcze lekcji, wolnych terminów ani wyjątków dostępności w tym dniu."
                selfScoped={selfScoped}
                weeklyAvailability={ownAvailability?.weeklyAvailability ?? null}
                dateExceptions={ownAvailability?.dateExceptions ?? []}
            />
        </div>
    );
};

export default LessonCalendarPage;
