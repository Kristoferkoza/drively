import { useEffect, useMemo, useState } from 'react';
import { Pressable, SectionList, View, type TextStyle } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    CalendarClock,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
} from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Group,
    Label,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    addDays,
    formatWeekRange,
    groupEventsByDay,
    startOfWeek,
} from '@/features/schoolWork/calendarAgenda';
import {
    fetchSchoolCalendarRange,
    type CalendarEvent,
} from '@/features/schoolWork/calendarApi';
import { cn } from '@/lib/cn';
import {
    formatDate,
    formatDayHeader,
    toISODate,
    toWarsawClockTime,
    warsawParts,
} from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// Clock times and counters are scanned down a column rather than read
// (DESIGN.md §5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * Lesson statuses that count as a drive of this week.
 *
 * `build_school_calendar_range` filters lessons by overlap alone, with no
 * status filter at all (apps/backend/apps/schools/services/calendar.py), so a
 * cancelled, expired or no-show lesson arrives in the payload as
 * `type: 'lesson'` exactly like a confirmed one. Counting those would put
 * drives that never happened into the two numbers at the top of the screen,
 * and could hand the marker to a lesson somebody already called off.
 *
 * It is an allow-list on purpose. A status this build has not heard of is left
 * out of the counters rather than added to them: the header is the most
 * authoritative thing on the screen, so it may state less than the truth but
 * never more, and the row itself is in the list either way.
 */
const COUNTED_LESSON_STATUSES = new Set(['proposed', 'scheduled', 'completed']);

/**
 * Lesson statuses that can still be underway or ahead.
 *
 * `completed` counts towards the week's totals, because it happened, but never
 * towards "Najbliższa": a lesson the instructor already closed is over,
 * whatever its hours say.
 */
const OPEN_LESSON_STATUSES = new Set(['proposed', 'scheduled']);

/** How often the two clock-derived claims are read again. */
const CLOCK_TICK_MS = 60_000;

/**
 * The instructor's week, as an agenda.
 *
 * The backend returns the caller's own calendar (a pure instructor) or a
 * default instructor's (a manager who can view all); the instructor picker is
 * a later PR. A deep link still guards on the lessons section, since hiding the
 * nav entry is not authorization.
 *
 * The week is the object of the screen, so the header names it and states the
 * numbers an instructor actually asks a week for: how many drives, how many
 * hours, and which one is next. Every event the backend sent stays in the list,
 * cancellations included, because "why is Tuesday empty" is answered by the row
 * that says "Odwołana". Only the counters and the marker are choosy, and what
 * they leave out is written down where they decide it.
 */
export default function SchoolLessonsCalendarScreen() {
    const colors = useThemeColors();
    const access = useSchoolAccess('lessons:view');
    /*
     * Weeks away from the current one, rather than a stored Monday.
     *
     * It turns "this is the current week" into a comparison with zero instead
     * of a date match, which is the invariant the marker depends on, and it
     * keeps the answer right across midnight and the turn of the year.
     */
    const [offset, setOffset] = useState(0);
    const now = useMinuteClock();

    const schoolUuid = access.schoolUuid;

    /*
     * The week is the school's week, not the device's.
     *
     * Every time in the payload is Warsaw wall clock (L26-MOB-B01), so the day
     * this screen calls "dziś" is read there too. `warsawParts` gives the
     * Warsaw calendar fields, and the local `Date` built from them is what
     * `startOfWeek` and `toISODate` (device-calendar by design) then work on,
     * so both halves of the screen agree about which day it is.
     */
    const { year, month, day } = warsawParts(now);
    const today = new Date(year, month - 1, day);
    const todayISO = toISODate(today);
    const tomorrowISO = toISODate(addDays(today, 1));
    const nowClock = toWarsawClockTime(now);

    const weekStart = addDays(startOfWeek(today), offset * 7);
    const dateFrom = toISODate(weekStart);
    const dateTo = toISODate(addDays(weekStart, 6));

    const calendar = useQuery({
        queryKey: ['school-calendar', schoolUuid, dateFrom],
        queryFn: () =>
            fetchSchoolCalendarRange(schoolUuid as string, dateFrom, dateTo),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(calendar.error);

    // No useMemo: the React Compiler refuses to optimise a component whose
    // manual memoization it cannot prove safe, and summarising one week of
    // events is cheaper than the hook that would wrap it.
    const week = summarise(calendar.data?.events ?? [], {
        todayISO,
        nowClock,
        isCurrentWeek: offset === 0,
    });

    const sections = useMemo(
        () =>
            groupEventsByDay(calendar.data?.events ?? []).map(
                ({ date, events }) => ({ title: date, data: events }),
            ),
        [calendar.data],
    );

    // Nothing is claimed before the answer arrives. An empty header over a
    // skeleton is honest; "0 jazd" while the request is still in flight is not,
    // and it is the first thing the reader would believe.
    const stats = calendar.data
        ? [
              // Stated only where it is true. `week.marked` is null on every
              // week but the current one, so paging forward drops the claim
              // instead of repeating it about a week that is not next.
              ...(week.marked
                  ? [
                        {
                            label: 'Najbliższa',
                            value: whenLabel(
                                week.marked,
                                todayISO,
                                tomorrowISO,
                                week.running,
                            ),
                        },
                    ]
                  : []),
              { label: 'Jazdy', value: String(week.driveCount) },
              { label: 'Godziny', value: formatHours(week.driveMinutes) },
          ]
        : [];

    const markerWord = week.running ? 'Teraz' : 'Najbliższa';
    const busy = calendar.isLoading || !!calendar.error;

    return (
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Zajęcia' }} />

            {/* The screen is full bleed, and SchoolGate's error answer carries
                no inset of its own, so the inset is given back in exactly that
                state. Its two EmptyState answers (no school, no permission)
                already pad themselves, and its spinner is centred. */}
            <View
                className={cn(
                    'flex-1',
                    access.status === 'error' && 'px-5 pt-5',
                )}
            >
                <SchoolGate
                    access={access}
                    deniedDescription="Nie masz uprawnień do kalendarza zajęć."
                >
                    <ScreenHeader
                        // No tile beside the title: the object here is a week,
                        // and a week has no short fact to carry. That tile
                        // takes a licence category or nothing at all.
                        eyebrow={weekEyebrow(offset)}
                        title={formatWeekRange(weekStart)}
                        stats={stats}
                    />

                    {/* 44 dp written in pixels, because NativeWind resolves
                        `rem` against 14 on native and `h-11` lands at 38.5 dp
                        (measured in components/ui/touchTargets.test.ts). */}
                    <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-2">
                        <WeekButton
                            label="Poprzedni tydzień"
                            icon={ChevronLeft}
                            onPress={() => setOffset((current) => current - 1)}
                        />
                        {/* The way back, in every list state rather than only
                            in the empty one: five taps forward is easy to do by
                            accident and tedious to undo. */}
                        {offset !== 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onPress={() => setOffset(0)}
                            >
                                Wróć do bieżącego tygodnia
                            </Button>
                        )}
                        <WeekButton
                            label="Następny tydzień"
                            icon={ChevronRight}
                            onPress={() => setOffset((current) => current + 1)}
                        />
                    </View>

                    <View className={cn(busy ? 'px-5 pt-4' : 'flex-1')}>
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
                                    `${item.type}-${item.uuid}-${index}`
                                }
                                renderSectionHeader={({ section }) => (
                                    <DayHeading
                                        iso={section.title}
                                        events={section.data}
                                        todayISO={todayISO}
                                        tomorrowISO={tomorrowISO}
                                    />
                                )}
                                // Android leaves this off by default, and a
                                // full week scrolls far enough that the reader
                                // stops knowing which day the rows under the
                                // thumb belong to.
                                stickySectionHeadersEnabled
                                renderItem={({ item }) => (
                                    <AgendaRow
                                        event={item}
                                        marker={
                                            item === week.marked
                                                ? markerWord
                                                : ''
                                        }
                                        chevronColor={
                                            colors['muted-foreground']
                                        }
                                    />
                                )}
                                showsVerticalScrollIndicator={false}
                                onRefresh={calendar.refetch}
                                refreshing={calendar.isRefetching}
                                contentContainerStyle={{ paddingBottom: 24 }}
                                ListEmptyComponent={
                                    <EmptyState
                                        icon={CalendarDays}
                                        title="Pusty tydzień"
                                        description="Nie ma tu jazd ani wpisów dostępności. Gdy coś zaplanujesz, pojawi się w tym miejscu."
                                    />
                                }
                            />
                        </QueryState>
                    </View>

                    {/* Outside the list, in every state. "Moja dostępność" has
                        exactly one entry point in the whole app and it is this
                        one, so putting it in the list's footer would hide it
                        behind four screens of scrolling on an ordinary week,
                        and behind nothing at all when the fetch fails. */}
                    <RelatedLinks />
                </SchoolGate>
            </View>
        </Screen>
    );
}

/**
 * A `Date` that keeps up with the wall clock, to the minute.
 *
 * Both clock-derived claims on this screen, which drive is next and which row
 * carries the marker, were otherwise frozen at fetch time: a screen left open
 * across 14:00 went on calling a lesson already underway the next one. A minute
 * is the resolution the claims are printed at, so it is the resolution they are
 * refreshed at.
 */
function useMinuteClock(): Date {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), CLOCK_TICK_MS);
        return () => clearInterval(timer);
    }, []);

    return now;
}

/** One step through the weeks, at the 44 dp floor DESIGN.md §4 asks for. */
function WeekButton({
    label,
    icon: Icon,
    onPress,
}: {
    label: string;
    icon: typeof ChevronLeft;
    onPress: () => void;
}) {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            // `md`, not `lg`: the radius follows the nesting, and a control
            // standing on a surface is not itself a surface (DESIGN.md §5).
            className="h-[44px] w-[44px] items-center justify-center rounded-md border border-border active:bg-muted"
        >
            <Icon size={20} color={colors.foreground} />
        </Pressable>
    );
}

/**
 * The day, named the way somebody standing in it would name it, and how much
 * driving it holds.
 *
 * The count is drives, not rows: a day can be three availability blocks and one
 * cancellation, and "4" beside "wtorek" would read as four jobs. A day with no
 * drive in it says nothing rather than "0 jazd", because a zero printed every
 * day teaches the eye to skip the line.
 */
function DayHeading({
    iso,
    events,
    todayISO,
    tomorrowISO,
}: {
    iso: string;
    events: readonly CalendarEvent[];
    todayISO: string;
    tomorrowISO: string;
}) {
    const drives = events.filter(isDrive).length;

    return (
        <View className="flex-row items-baseline justify-between gap-3 border-b border-border bg-background px-5 pb-2 pt-6">
            <Label className="shrink">
                {dayHeading(iso, todayISO, tomorrowISO)}
            </Label>
            {drives > 0 && (
                <Label style={TABULAR}>
                    {`${drives} ${plural(drives, 'jazda', 'jazdy', 'jazd')}`}
                </Label>
            )}
        </View>
    );
}

/**
 * One entry of the day, as a row rather than a card.
 *
 * A week of identical cards, each with its own border, radius and padding, is
 * not a week of objects: it is a list, and the chrome repeats once per item.
 * What differs between rows is when, what, and whether anything is wrong with
 * it, so those are the three lines, each clamped to one so the times stay a
 * column. The full text is still spoken to a screen reader.
 */
function AgendaRow({
    event,
    marker,
    chevronColor,
}: {
    event: CalendarEvent;
    /** The one word this row is marked with, or '' for every other row. */
    marker: string;
    chevronColor: string;
}) {
    // Only a lesson has a detail screen. Free slots, availability blocks and
    // unavailability are calendar background: making them look tappable would
    // promise a screen that does not exist.
    const lessonUuid =
        event.type === 'lesson' && event.uuid ? event.uuid : null;

    // The whole row said once, for a reader who cannot see the columns. It
    // opens on the phrase the previous version of this screen announced, and
    // the marker word is in here too, because a mark that exists only as a blue
    // bar does not exist for a screen reader.
    const spoken = [
        lessonUuid
            ? `Jazda ${event.startTime}, ${event.title}`
            : `${event.title}, ${event.startTime}`,
        `do ${event.endTime}`,
        marker,
        event.statusLabel,
        event.subtitle,
    ]
        .filter(Boolean)
        .join('. ');

    const row = (
        <View
            // The stripe sits inside the gutter rather than pushing the text
            // across, so the marked row keeps the same time column as its
            // neighbours.
            className="relative min-h-[56px] flex-row items-center gap-3 border-b border-border px-5 py-3"
            accessible={lessonUuid === null}
            accessibilityLabel={lessonUuid === null ? spoken : undefined}
        >
            {marker !== '' && (
                <View
                    testID="school-agenda-marker"
                    aria-hidden
                    // `--primary`, not `--marker`: DESIGN.md §5 point 2 gives
                    // the marker token to the `Card` primitive, one card per
                    // view, and this is a row. The colour still means what §5
                    // says it means, and the word beside it says the same thing
                    // in Polish, so the bar is never the only signal.
                    className="absolute bottom-0 left-0 top-0 w-1 bg-primary"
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
                        numberOfLines={1}
                        className={cn('text-dense', statusColour(event))}
                    >
                        {event.statusLabel}
                    </Text>
                )}

                {event.subtitle !== '' && (
                    <Text
                        numberOfLines={1}
                        className="text-caption text-muted-foreground"
                    >
                        {event.subtitle}
                    </Text>
                )}
            </View>

            {marker !== '' && <Label className="text-link">{marker}</Label>}

            {lessonUuid !== null && (
                <ChevronRight size={18} color={chevronColor} />
            )}
        </View>
    );

    if (lessonUuid === null) return row;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={spoken}
            onPress={() => router.push(`/szkola/jazda/${lessonUuid}`)}
            className="active:bg-muted"
        >
            {row}
        </Pressable>
    );
}

/**
 * The two screens this one hands off to.
 *
 * They are the list's footer when there is a list, and are rendered beside the
 * skeleton and the error when there is not, so neither door is ever missing.
 */
function RelatedLinks() {
    return (
        <Group title="Powiązane">
            {/* The agenda answers "what is my Thursday"; the list answers
                "what still needs me". Different questions, so the queue keeps
                its own screen rather than becoming a filter here. */}
            <NavRow
                icon={ClipboardList}
                label="Lista jazd i rozliczenia"
                description="Jazdy do zamknięcia i rozliczenia"
                onPress={() => router.push('/szkola/jazdy')}
            />
            {/* The weekly plan is set in the panel; what moves is a single
                Tuesday, and that is entered here. */}
            <NavRow
                icon={CalendarClock}
                label="Moja dostępność"
                description="Wyjątki od stałego grafiku"
                onPress={() => router.push('/szkola/dostepnosc')}
                last
            />
        </Group>
    );
}

/**
 * What the header may state about the week on screen, and nothing more.
 *
 * Two rules keep it honest.
 *
 * A drive is a lesson whose status says it happened or is still going to. The
 * payload carries all six lesson statuses, so without that check the counters
 * would include lessons that were called off, and the marker could land on one
 * (see COUNTED_LESSON_STATUSES).
 *
 * "Najbliższa" is stated only for the current week, because the query only ever
 * returns the week on screen. On week +3 the earliest drive of that week is not
 * the next drive at all: the real one may be this afternoon, in a week no
 * longer displayed. Rather than weaken the word until it is true of any week,
 * the screen makes the claim where it holds and says nothing elsewhere.
 *
 * "Now" is read on the Warsaw clock, because the times in the payload are the
 * school's wall clock (L26-MOB-B01): on a phone set to another zone a local
 * `now` would either bury a lesson still ahead or promise one already over.
 */
function summarise(
    events: readonly CalendarEvent[],
    {
        todayISO,
        nowClock,
        isCurrentWeek,
    }: { todayISO: string; nowClock: string; isCurrentWeek: boolean },
) {
    const drives = events.filter(isDrive);

    const open = isCurrentWeek
        ? events
              .filter(isOpenDrive)
              .sort((a, b) =>
                  `${a.date}T${a.startTime}`.localeCompare(
                      `${b.date}T${b.startTime}`,
                  ),
              )
        : [];

    const running =
        open.find(
            (event) =>
                event.date === todayISO &&
                event.startTime <= nowClock &&
                event.endTime > nowClock,
        ) ?? null;

    const next =
        open.find(
            (event) =>
                event.date > todayISO ||
                (event.date === todayISO && event.startTime > nowClock),
        ) ?? null;

    return {
        driveCount: drives.length,
        driveMinutes: drives.reduce(
            (total, event) => total + durationMinutes(event),
            0,
        ),
        // Null on every week but the current one, and null on the current week
        // once nothing is left in it: the screen never claims an absence it
        // cannot see, it simply stops stating the fact.
        marked: running ?? next,
        running: running !== null,
    };
}

/** A lesson that counts towards this week's totals. */
function isDrive(event: CalendarEvent): boolean {
    return event.type === 'lesson' && COUNTED_LESSON_STATUSES.has(event.status);
}

/** A lesson that can still be underway or ahead of the clock. */
function isOpenDrive(event: CalendarEvent): boolean {
    return event.type === 'lesson' && OPEN_LESSON_STATUSES.has(event.status);
}

/** Minutes between two "HH:MM" wall-clock times, never negative, never NaN. */
function durationMinutes(event: CalendarEvent): number {
    const minutes = (value: string) => {
        const [hours, rest] = value.split(':').map(Number);
        return hours * 60 + rest;
    };
    const span = minutes(event.endTime) - minutes(event.startTime);
    return Number.isFinite(span) ? Math.max(0, span) : 0;
}

/**
 * A week's driving time in hours, because "390" is a number nobody converts in
 * their head. A practical hour really is 60 minutes here, so this is not a
 * conversion between two senses of the word. One decimal, Polish separator, no
 * trailing zero.
 */
function formatHours(minutes: number): string {
    return `${String(Math.round(minutes / 6) / 10).replace('.', ',')} h`;
}

/**
 * The colour of the status line, when the status has earned one.
 *
 * `destructive` has two producers on this endpoint and they do not mean the
 * same thing (apps/backend/apps/schools/services/calendar.py):
 * `_availability_tone()` ships it for time an instructor booked off, which is
 * neither an error nor a risk, while `CALENDAR_LESSON_STATUS_TONES['NO_SHOW']`
 * ships it for "Nieobecność", which is exactly the failure DESIGN.md §5
 * reserves red for. The tone alone cannot tell the two apart, so the row asks
 * what kind of event sent it.
 *
 * Everything else stays muted deliberately. `primary` is SCHEDULED, the normal
 * state of nearly every row, and `secondary` is somebody's weekly schedule:
 * colouring the rule leaves nothing to colour the exception with. The word is
 * printed either way, so no status depends on its colour to be read.
 */
function statusColour(event: CalendarEvent): string {
    if (event.tone === 'destructive') {
        return event.type === 'lesson'
            ? 'text-destructive'
            : 'text-muted-foreground';
    }
    if (event.tone === 'warning') return 'text-warning';
    if (event.tone === 'success') return 'text-success';
    return 'text-muted-foreground';
}

/** "Ten tydzień", "Za 2 tygodnie", "5 tygodni temu". */
function weekEyebrow(offset: number): string {
    if (offset === 0) return 'Ten tydzień';

    const weeks = Math.abs(offset);
    const noun = plural(weeks, 'tydzień', 'tygodnie', 'tygodni');
    if (offset > 0) return weeks === 1 ? 'Za tydzień' : `Za ${weeks} ${noun}`;
    return weeks === 1 ? 'Tydzień temu' : `${weeks} ${noun} temu`;
}

/**
 * The day, named the way somebody standing in it would.
 *
 * "wtorek, 01.09.2026" is correct and useless at the top of a list: the reader
 * has to work out whether that is today. Two days get their own word, the rest
 * keep the full date, which is what tells them apart.
 */
function dayHeading(iso: string, today: string, tomorrow: string): string {
    if (iso === today) return `Dziś, ${formatDate(iso)}`;
    if (iso === tomorrow) return `Jutro, ${formatDate(iso)}`;
    return formatDayHeader(iso);
}

/** "Teraz, do 15:30", "Dziś, 14:00", "Jutro, 08:00", "07.09, 08:00". */
function whenLabel(
    event: CalendarEvent,
    today: string,
    tomorrow: string,
    running: boolean,
): string {
    if (running) return `Teraz, do ${event.endTime}`;
    if (event.date === today) return `Dziś, ${event.startTime}`;
    if (event.date === tomorrow) return `Jutro, ${event.startTime}`;
    return `${shortDate(event.date)}, ${event.startTime}`;
}

/** "07.09": the year is noise inside a window one week long. */
function shortDate(iso: string): string {
    const [, month, day] = iso.split('-');
    return `${day}.${month}`;
}
