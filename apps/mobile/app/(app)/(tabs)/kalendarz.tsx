import { useMemo, useState } from 'react';
import { Pressable, SectionList, View, type TextStyle } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight, ListFilter } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import {
    CALENDAR_WINDOW_DAYS,
    fetchCalendarRange,
    type CalendarEvent,
    type CalendarRange,
} from '@/features/calendar/api';
import {
    defaultVisibleTypes,
    getEventCourseUuid,
    groupByDay,
} from '@/features/calendar/groupByDay';
import { cn } from '@/lib/cn';
import {
    formatDate,
    formatDayHeader,
    toISODate,
    toWarsawClockTime,
    toWarsawISODate,
} from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// Clock times and counters are scanned down a column rather than read
// (DESIGN.md §5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * The types that are an appointment somebody has to turn up for.
 *
 * The legend's visible half also carries `availability_segment`, which records
 * when an instructor declared themselves free rather than something they have
 * to attend. Calling that "your next commitment" would answer a question nobody
 * asked, so only the header skips it; the list still shows it.
 */
const APPOINTMENT_TYPES = new Set([
    'student_lesson',
    'instructor_lesson',
    'student_theory_session',
]);

type CalendarView = 'plan' | 'all';

/**
 * Everything this person has coming, across every school (L26-MOB-D01).
 *
 * Two weeks forward, starting today: the backend caps the window at 31 days and
 * a phone is a list, not a wall calendar. "What is next" is the question, so
 * the answer is stated on the plate before the list starts, and the list is
 * what supports it. A month to scroll would be a different, worse answer.
 *
 * The screen used to open on a naked filter pill above a stack of identical
 * cards. The tab bar hides the header, so `Stack.Screen`'s title reached only
 * the tab label, overriding the short one the layout picked; and a confirmed
 * lesson next Friday looked exactly like a proposal that expires tomorrow.
 * Ranking now rides on the row, not on a badge that every row carries.
 *
 * A lesson of the learner's own course opens that course, where cancelling and
 * answering a proposal already live. The calendar deliberately does not grow
 * its own copies of those buttons: two places to cancel one lesson is two
 * places to get the confirmation wording wrong.
 */
export default function LearnerCalendarScreen() {
    const colors = useThemeColors();
    const [showAll, setShowAll] = useState(false);

    const { dateFrom, dateTo } = useMemo(() => {
        const today = new Date();
        const end = new Date(today);
        end.setDate(end.getDate() + CALENDAR_WINDOW_DAYS);
        return { dateFrom: toISODate(today), dateTo: toISODate(end) };
    }, []);

    const calendar = useQuery({
        queryKey: ['user-calendar', dateFrom, dateTo],
        queryFn: () => fetchCalendarRange(dateFrom, dateTo),
    });
    useAuthErrorSignOut(calendar.error);

    const sections = useMemo(() => {
        const data = calendar.data;
        if (!data) return [];

        const visible = new Set(defaultVisibleTypes(data.legend));
        const events = showAll
            ? data.events
            : data.events.filter((event) => visible.has(event.type));

        return groupByDay(events).map((day) => ({
            title: day.date,
            data: day.events,
        }));
    }, [calendar.data, showAll]);

    /*
     * Whether the school is worth naming on every row.
     *
     * This timeline spans every school the person belongs to, and with two of
     * them "which school is this Tuesday" is the question the screen exists to
     * answer. With one, the same name under every entry is a line that never
     * varies, which is the definition of noise.
     */
    const manySchools = useMemo(() => {
        const names = new Set(
            (calendar.data?.events ?? [])
                .map((event) => event.schoolName)
                .filter((name): name is string => Boolean(name)),
        );
        return names.size > 1;
    }, [calendar.data]);

    /*
     * The backend marks free slots and school availability as hidden by
     * default. On a laptop they are a background the eye skips; here they would
     * be four fifths of the list. The count names how many rows the filter is
     * holding back, so "puste dwa tygodnie" and "schowane czterdzieści wolnych
     * godzin" cannot look the same.
     */
    const hiddenCount = useMemo(() => {
        const data = calendar.data;
        if (!data) return 0;
        const visible = new Set(defaultVisibleTypes(data.legend));
        return data.events.filter((event) => !visible.has(event.type)).length;
    }, [calendar.data]);

    const summary = useMemo(() => summarise(calendar.data), [calendar.data]);

    // Nothing is claimed before the answer arrives. An empty plate over a
    // skeleton is honest; "brak terminu" while the request is still in flight
    // is not, and it is the first thing the reader would believe.
    const stats = calendar.data
        ? [
              {
                  label: 'Najbliższy termin',
                  value: summary.next
                      ? whenLabel(
                            summary.next,
                            summary.todayISO,
                            summary.tomorrowISO,
                        )
                      : 'brak terminu',
              },
              // Stated only when there is something to state. A counter that
              // reads zero most days teaches the eye to skip it, and then it is
              // missed on the day it matters.
              ...(summary.awaitingAnswer > 0
                  ? [
                        {
                            label: 'Do potwierdzenia',
                            value: String(summary.awaitingAnswer),
                        },
                    ]
                  : []),
          ]
        : [];

    // An empty list means two different things and the old screen told the
    // first-run story in both. With the filter on and everything behind it,
    // "nic w najbliższych dwóch tygodniach" contradicts the control right above
    // it, which is busy counting the rows it hides.
    const emptyByFilter = !showAll && hiddenCount > 0;

    return (
        <Screen edges={['top']}>
            <ScreenHeader
                // No plate. This calendar spans every school and both roles, so
                // there is no one licence category to put on it, and the plate
                // carries a real short fact or nothing at all.
                eyebrow={`${shortDate(dateFrom)} - ${shortDate(dateTo)}`}
                title="Najbliższe dwa tygodnie"
                stats={stats}
            />

            {/* One question with two answers, so it is one control. A lone chip
                floating over a list reads as a tag on the first row, and
                nothing about it says that picking it drops the other view. */}
            {hiddenCount > 0 && (
                <View className="px-5 pb-2 pt-4">
                    <SegmentedControl<CalendarView>
                        options={[
                            { value: 'plan', label: 'Twój plan' },
                            {
                                value: 'all',
                                label: `Wszystko (${hiddenCount})`,
                            },
                        ]}
                        value={showAll ? 'all' : 'plan'}
                        onChange={(view) => setShowAll(view === 'all')}
                    />
                </View>
            )}

            {/* The list is full bleed by design: a row's hairline runs edge to
                edge and every row pays its own px-5, so this Screen carries no
                page inset. QueryState pads neither its skeleton nor its error,
                so the inset is given back in exactly those two states. */}
            <View
                className={cn(
                    'flex-1',
                    (calendar.isLoading || !!calendar.error) && 'px-5',
                )}
            >
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję kalendarz"
                    isLoading={calendar.isLoading}
                    isError={!!calendar.error}
                    onRetry={calendar.refetch}
                    errorText="Nie udało się wczytać kalendarza."
                >
                    <SectionList
                        className="flex-1"
                        sections={sections}
                        keyExtractor={(item, index) =>
                            `${item.type}:${item.uuid}:${index}`
                        }
                        renderSectionHeader={({ section }) => (
                            <View className="flex-row items-baseline justify-between gap-3 border-b border-border bg-background px-5 pb-2 pt-6">
                                <Label className="shrink">
                                    {dayHeading(
                                        section.title,
                                        summary.todayISO,
                                        summary.tomorrowISO,
                                    )}
                                </Label>
                                <Label style={TABULAR}>
                                    {`${section.data.length} ${plural(
                                        section.data.length,
                                        'termin',
                                        'terminy',
                                        'terminów',
                                    )}`}
                                </Label>
                            </View>
                        )}
                        // Android leaves this off by default, and a fortnight
                        // scrolls far enough that the reader stops knowing
                        // which day the rows under the thumb belong to.
                        stickySectionHeadersEnabled
                        renderItem={({ item }) => (
                            <AgendaRow
                                event={item}
                                showSchool={manySchools}
                                chevronColor={colors['muted-foreground']}
                            />
                        )}
                        showsVerticalScrollIndicator={false}
                        onRefresh={calendar.refetch}
                        refreshing={calendar.isRefetching}
                        contentContainerStyle={{ paddingBottom: 24 }}
                        ListEmptyComponent={
                            emptyByFilter ? (
                                <EmptyState
                                    icon={ListFilter}
                                    title="Nic w Twoim planie"
                                    // Phrased without a verb: Polish agrees the
                                    // verb with the count as well as the noun
                                    // ("zostaje 1 pozycja" but "zostają 3
                                    // pozycje"), and a colon is correct for
                                    // every number.
                                    description={`Poza listą: ${hiddenCount} ${plural(
                                        hiddenCount,
                                        'pozycja',
                                        'pozycje',
                                        'pozycji',
                                    )} z tego okresu.`}
                                    action={
                                        <Button
                                            variant="outline"
                                            onPress={() => setShowAll(true)}
                                        >
                                            Pokaż wszystko
                                        </Button>
                                    }
                                />
                            ) : (
                                <EmptyState
                                    icon={CalendarDays}
                                    title="Nic w najbliższych dwóch tygodniach"
                                    description="Gdy szkoła zaplanuje jazdę albo zaproponuje termin, zobaczysz go tutaj."
                                />
                            )
                        }
                    />
                </QueryState>
            </View>
        </Screen>
    );
}

/**
 * One entry of the day, as a row rather than a card.
 *
 * Forty cards carrying the same three fields are not forty objects, they are a
 * list, and giving each one a border, a radius and its own padding spends the
 * screen on chrome that repeats. What differs between rows is when, what, and
 * whether anything is wrong with it, so those are the three lines.
 *
 * Every line is capped at one, which is what keeps the times on the left
 * aligned down the fortnight: a status that wrapped for some items and not for
 * others made the rows different heights in a list meant to be sampled rather
 * than parsed. The full text is still spoken to a screen reader.
 */
function AgendaRow({
    event,
    showSchool,
    chevronColor,
}: {
    event: CalendarEvent;
    /** Only when the timeline actually spans more than one school. */
    showSchool: boolean;
    chevronColor: string;
}) {
    const courseUuid = getEventCourseUuid(event);
    const awaiting = isAwaitingAnswer(event);
    const meta = metaLine(event);
    const school = showSchool ? (event.schoolName ?? '') : '';

    // The whole row said once, for a reader who cannot see the columns. It
    // opens on the title and the start time, the pair the old pressable
    // announced on its own, and then says what the eye gets from the rest.
    // The school is spoken even when the rows do not print it: a screen reader
    // hears one entry at a time and cannot see that the whole list is one
    // school, which is what makes the printed line redundant for the eye.
    const spoken = [
        `${event.title}, ${event.startTime}`,
        `do ${event.endTime}`,
        event.statusLabel,
        meta,
        event.schoolName ?? '',
    ]
        .filter(Boolean)
        .join('. ');

    const row = (
        <View
            // The stripe sits inside the gutter rather than pushing the text
            // across, so the time column stays a column even when the row above
            // it is a proposal and this one is not.
            className="relative min-h-[56px] flex-row items-center gap-3 border-b border-border px-5 py-3"
            accessible={courseUuid === null}
            accessibilityLabel={courseUuid === null ? spoken : undefined}
        >
            {awaiting && (
                <View
                    testID="calendar-row-awaiting"
                    aria-hidden
                    // The one exception this list marks, and never the only
                    // signal: the status underneath says the same thing in
                    // Polish (DESIGN.md §5).
                    className="absolute bottom-0 left-0 top-0 w-1 bg-warning"
                />
            )}

            <View className="items-end">
                <Text weight="bold" className="text-dense" style={TABULAR}>
                    {event.startTime}
                </Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {event.endTime}
                </Text>
            </View>

            <View className="flex-1 gap-0.5">
                <Text weight="bold" numberOfLines={1} className="text-dense">
                    {event.title}
                </Text>

                {event.statusLabel !== '' && (
                    <Text
                        weight={awaiting ? 'bold' : 'regular'}
                        numberOfLines={1}
                        className={cn('text-dense', statusColour(event.tone))}
                    >
                        {event.statusLabel}
                    </Text>
                )}

                {meta !== '' && (
                    <Text
                        numberOfLines={1}
                        className="text-caption text-muted-foreground"
                    >
                        {meta}
                    </Text>
                )}

                {/* The school keeps a line of its own. This timeline spans
                    every school the person belongs to, so which one a Tuesday
                    belongs to is the point of the screen; appended to the meta
                    line it was simply the first thing the ellipsis ate. */}
                {school !== '' && (
                    <Text
                        numberOfLines={1}
                        className="text-caption text-muted-foreground"
                    >
                        {school}
                    </Text>
                )}
            </View>

            {courseUuid !== null && (
                <ChevronRight size={18} color={chevronColor} />
            )}
        </View>
    );

    // A row with no course is not a door. Making it look tappable would promise
    // a screen that does not exist for a free slot or somebody's own schedule.
    if (courseUuid === null) return row;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={spoken}
            onPress={() => router.push(`/kurs/${courseUuid}`)}
            className="active:bg-muted"
        >
            {row}
        </Pressable>
    );
}

/**
 * The two facts the plate states, and the two dates the day headings need.
 *
 * "Next" is read on the Warsaw clock rather than the device's, because the
 * times in the payload are the school's wall clock (L26-MOB-B01): on a phone
 * set to another zone, comparing them against a local `now` would either bury a
 * lesson that is still ahead or promise one that is already over.
 */
function summarise(data: CalendarRange | undefined) {
    const now = new Date();
    const todayISO = toWarsawISODate(now);
    const nowClock = toWarsawClockTime(now);
    const events = data?.events ?? [];

    const ahead = events
        .filter(
            (event) =>
                APPOINTMENT_TYPES.has(event.type) &&
                (event.date > todayISO ||
                    (event.date === todayISO && event.endTime > nowClock)),
        )
        .sort((a, b) =>
            `${a.date}T${a.startTime}`.localeCompare(
                `${b.date}T${b.startTime}`,
            ),
        );

    return {
        todayISO,
        tomorrowISO: nextDay(todayISO),
        next: ahead[0] ?? null,
        awaitingAnswer: events.filter(isAwaitingAnswer).length,
    };
}

/**
 * A lesson of this person's own course that is waiting for their answer.
 *
 * `proposed` is the backend's own status for a lesson nobody has confirmed yet,
 * and the course check is what makes it *this* person's answer: the same
 * timeline carries lessons they teach, and one of those proposals is waiting
 * for somebody else. Counting it here would send them looking for a button
 * that is not theirs to press.
 */
function isAwaitingAnswer(event: CalendarEvent): boolean {
    return event.status === 'proposed' && getEventCourseUuid(event) !== null;
}

/**
 * The status is a word first and a colour second, so it survives a bad screen
 * and a colour-blind reader (DESIGN.md §5).
 *
 * The tone comes from the backend, which is the only place that knows what a
 * given entry means: `awaiting_school_confirmation` ships `warning` and is not
 * `status === 'proposed'`, a bookable slot ships `success`, and an instructor's
 * own booked time off ships `destructive` while being neither an error nor a
 * risk. Re-deriving any of that on the client got all three wrong, and put a
 * planned holiday on the list in alarm red.
 *
 * `destructive` is deliberately not mapped to red here. On this screen the tone
 * marks unavailability, not failure, and DESIGN.md §5 reserves red for error,
 * risk and destruction. It reads as muted, which is what an entry nobody has to
 * act on should look like.
 */
function statusColour(tone: string): string {
    if (tone === 'warning') return 'text-warning';
    if (tone === 'success') return 'text-success';
    return 'text-muted-foreground';
}

/**
 * The row's one supporting line, with nothing said twice.
 *
 * A lesson's subtitle already carries the instructor ("Jan Kowalski · Toyota
 * Yaris"), so appending `instructorName` printed the same person twice on every
 * lesson row. A theory class carries its topic there instead, and then the
 * teacher is worth naming.
 */
function metaLine(event: CalendarEvent): string {
    const parts: string[] = [];
    // The school is not here: it gets its own line in the row, because on a
    // timeline that spans several schools it is the fact most worth keeping.
    for (const part of [event.subtitle, event.instructorName]) {
        if (part && !parts.some((seen) => seen.includes(part))) {
            parts.push(part);
        }
    }
    return parts.join(' · ');
}

/**
 * The day, named the way somebody standing in it would name it.
 *
 * "poniedziałek, 01.09.2026" is correct and useless at the top of a list: the
 * reader has to work out whether that is today. Two days get their own word,
 * and the rest keep the full date, which is what tells them apart.
 */
function dayHeading(iso: string, today: string, tomorrow: string): string {
    if (iso === today) return `Dziś, ${formatDate(iso)}`;
    if (iso === tomorrow) return `Jutro, ${formatDate(iso)}`;
    return formatDayHeader(iso);
}

/** "Dziś, 14:00" inside the next two days, "03.09, 08:00" after them. */
function whenLabel(
    event: CalendarEvent,
    today: string,
    tomorrow: string,
): string {
    if (event.date === today) return `Dziś, ${event.startTime}`;
    if (event.date === tomorrow) return `Jutro, ${event.startTime}`;
    return `${shortDate(event.date)}, ${event.startTime}`;
}

/** "29.08": the year is noise inside a window two weeks long. */
function shortDate(iso: string): string {
    const [, month, day] = iso.split('-');
    return `${day}.${month}`;
}

/** The day after an ISO date, by calendar fields, so no offset can shift it. */
function nextDay(iso: string): string {
    const [year, month, day] = iso.split('-').map(Number);
    return toISODate(new Date(year, month - 1, day + 1));
}
