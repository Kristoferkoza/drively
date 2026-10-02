import { useEffect, useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    IconButton,
    QueryState,
    Screen,
    ScreenHeader,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    AgendaRow,
    DayHeading,
    RelatedLinks,
    isDrive,
} from '@/features/schoolWork/SchoolAgendaRows';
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
    shortDate,
    toISODate,
    toWarsawClockTime,
    warsawParts,
} from '@/lib/date';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// `completed` counts towards the week's totals, never towards "Najbliższa".
const OPEN_LESSON_STATUSES = new Set(['proposed', 'scheduled']);

const CLOCK_TICK_MS = 60_000;

// The backend answers with the caller's own calendar, or a default instructor's
// for a manager who may view all.
export default function SchoolLessonsCalendarScreen() {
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

                    <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-2">
                        <IconButton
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
                        <IconButton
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

function isOpenDrive(event: CalendarEvent): boolean {
    return event.type === 'lesson' && OPEN_LESSON_STATUSES.has(event.status);
}

/** Minutes between two "HH:MM" wall-clock times, never negative, never NaN. */
function durationMinutes(event: CalendarEvent): number {
    const minutes = (value: string) => {
        const [hours = NaN, rest = NaN] = value.split(':').map(Number);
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

/** "Ten tydzień", "Za 2 tygodnie", "5 tygodni temu". */
function weekEyebrow(offset: number): string {
    if (offset === 0) return 'Ten tydzień';

    const weeks = Math.abs(offset);
    const noun = plural(weeks, 'tydzień', 'tygodnie', 'tygodni');
    if (offset > 0) return weeks === 1 ? 'Za tydzień' : `Za ${weeks} ${noun}`;
    return weeks === 1 ? 'Tydzień temu' : `${weeks} ${noun} temu`;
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
