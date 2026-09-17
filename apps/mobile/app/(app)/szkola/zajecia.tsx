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
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';
import { useThemeColors } from '@/theme/useThemeColors';

// Times and counters are scanned down a column, so the digits must not shift.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The backend filters the range by overlap alone, so a cancelled, expired or
// no-show lesson arrives here too. An unknown status stays out of the counters.
const COUNTED_LESSON_STATUSES = new Set(['proposed', 'scheduled', 'completed']);

// `completed` counts towards the week's totals, never towards "Najbliższa".
const OPEN_LESSON_STATUSES = new Set(['proposed', 'scheduled']);

const CLOCK_TICK_MS = 60_000;

// The backend answers with the caller's own calendar, or a default instructor's
// for a manager who may view all.
export default function SchoolLessonsCalendarScreen() {
    const colors = useThemeColors();
    const access = useSchoolAccess('lessons:view');
    // Weeks away from the current one, so "current week" is a comparison with
    // zero rather than a date match that midnight or new year could break.
    const [offset, setOffset] = useState(0);
    const now = useMinuteClock();

    const schoolUuid = access.schoolUuid;

    // Every time in the payload is Warsaw wall clock, so the day this screen
    // calls "dziś" is read there too, not from the device calendar.
    const { year, month, day } = warsawParts(now);
    const today = new Date(year, month - 1, day);
    const todayISO = toISODate(today);
    const tomorrowISO = toISODate(addDays(today, 1));
    const nowClock = toWarsawClockTime(now);

    const weekStart = addDays(startOfWeek(today), offset * 7);
    const dateFrom = toISODate(weekStart);
    const dateTo = toISODate(addDays(weekStart, 6));

    const calendar = useQuery({
        queryKey: keys.schoolCalendar.range(schoolUuid, dateFrom),
        queryFn: () =>
            fetchSchoolCalendarRange(schoolUuid as string, dateFrom, dateTo),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(calendar.error);

    // No useMemo: summarising one week costs less than the hook would, and the
    // React Compiler skips a component whose manual memoization it cannot prove.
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

    // No counters before the answer arrives: "0 jazd" over a skeleton reads as
    // a fact rather than as a pending request.
    const stats = calendar.data
        ? [
              // `week.marked` is null on every week but the current one.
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

            {/* The screen is full bleed and SchoolGate's error answer brings no
                inset of its own, unlike its empty states. */}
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
                        // No tile beside the title: it takes a licence category
                        // or nothing, and a week has neither.
                        eyebrow={weekEyebrow(offset)}
                        title={formatWeekRange(weekStart)}
                        stats={stats}
                    />

                    {/* 44 dp in pixels: NativeWind resolves `rem` against 14 on
                        native, so `h-11` would land at 38.5 dp. */}
                    <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-2">
                        <WeekButton
                            label="Poprzedni tydzień"
                            icon={ChevronLeft}
                            onPress={() => setOffset((current) => current - 1)}
                        />
                        {/* Present in every list state: five taps forward are
                            easy to do by accident and tedious to undo. */}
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
                                // Android leaves this off by default, and a full
                                // week scrolls far enough to lose the day.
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

                    {/* Outside the list, in every state: this is the only entry
                        point to "Moja dostępność" in the app. */}
                    <RelatedLinks />
                </SchoolGate>
            </View>
        </Screen>
    );
}

// Which drive is next and which row is marked would otherwise freeze at fetch
// time, and a screen left open across 14:00 kept calling a running lesson next.
function useMinuteClock(): Date {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), CLOCK_TICK_MS);
        return () => clearInterval(timer);
    }, []);

    return now;
}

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
            // `md`, not `lg`: a control standing on a surface is not a surface.
            className="h-[44px] w-[44px] items-center justify-center rounded-md border border-border active:bg-muted"
        >
            <Icon size={20} color={colors.foreground} />
        </Pressable>
    );
}

// The count is drives, not rows, because a day also holds availability blocks
// and cancellations. A day with no drive says nothing rather than "0 jazd".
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

// Three lines, each clamped to one so the times stay a column. The full text
// still reaches a screen reader through `spoken` below.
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
    // Only a lesson has a detail screen; slots and availability are background.
    const lessonUuid =
        event.type === 'lesson' && event.uuid ? event.uuid : null;

    // The whole row said once, marker word included: a blue bar alone does not
    // exist for a screen reader.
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
            // The stripe sits inside the gutter, so a marked row keeps the same
            // time column as its neighbours.
            className="relative min-h-[56px] flex-row items-center gap-3 border-b border-border px-5 py-3"
            accessible={lessonUuid === null}
            accessibilityLabel={lessonUuid === null ? spoken : undefined}
        >
            {marker !== '' && (
                <View
                    testID="school-agenda-marker"
                    aria-hidden
                    // `--primary`, not `--marker`: the marker token belongs to
                    // the `Card` primitive, and this is a row.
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
            onPress={() =>
                router.push(schoolRoutes.lesson.format({ uuid: lessonUuid }))
            }
            className="active:bg-muted"
        >
            {row}
        </Pressable>
    );
}

function RelatedLinks() {
    return (
        <Group title="Powiązane">
            {/* The agenda answers "what is my Thursday", the list answers "what
                still needs me", so the queue keeps its own screen. */}
            <NavRow
                icon={ClipboardList}
                label="Lista jazd i rozliczenia"
                description="Jazdy do zamknięcia i rozliczenia"
                onPress={() => router.push(schoolRoutes.lessons.format())}
            />
            {/* The standing plan is set in the panel; a single moved Tuesday is
                entered here. */}
            <NavRow
                icon={CalendarClock}
                label="Moja dostępność"
                description="Wyjątki od stałego grafiku"
                onPress={() => router.push(schoolRoutes.availability.format())}
                last
            />
        </Group>
    );
}

// "Najbliższa" only for the current week: the query returns one week, so on
// week +3 its earliest drive is not the next drive. "Now" is the Warsaw clock,
// because the payload times are the school's wall clock, not the device's.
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
        // Null on any week but the current one, and on a current week with
        // nothing left in it.
        marked: running ?? next,
        running: running !== null,
    };
}

function isDrive(event: CalendarEvent): boolean {
    return event.type === 'lesson' && COUNTED_LESSON_STATUSES.has(event.status);
}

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

// One decimal, Polish separator. A practical hour is 60 minutes here, so this
// is arithmetic rather than a conversion between two senses of the word.
function formatHours(minutes: number): string {
    return `${String(Math.round(minutes / 6) / 10).replace('.', ',')} h`;
}

// The backend sends `destructive` both for booked-off time and for a no-show, so
// the tone alone cannot tell them apart and the row asks for the event type. Every
// other tone stays muted: colouring the rule leaves nothing for the exception.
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

// Today and tomorrow get their own word, so the reader does not have to work
// out whether "wtorek, 01.09.2026" is today.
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
