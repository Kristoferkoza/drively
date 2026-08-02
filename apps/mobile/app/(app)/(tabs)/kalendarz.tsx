import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight } from 'lucide-react-native';

import {
    Badge,
    Card,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import {
    CALENDAR_WINDOW_DAYS,
    fetchCalendarRange,
    type CalendarEvent,
} from '@/features/calendar/api';
import {
    defaultVisibleTypes,
    getEventCourseUuid,
    groupByDay,
} from '@/features/calendar/groupByDay';
import { formatDayHeader, toISODate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * Everything this person has coming, across every school (L26-MOB-D01).
 *
 * Two weeks forward, starting today: the backend caps the window at 31 days and
 * a phone is a list, not a wall calendar. "What is next" is the question; a
 * month to scroll would be a different, worse answer.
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

    const hiddenCount = useMemo(() => {
        const data = calendar.data;
        if (!data) return 0;
        const visible = new Set(defaultVisibleTypes(data.legend));
        return data.events.filter((event) => !visible.has(event.type)).length;
    }, [calendar.data]);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Mój kalendarz' }}
            />

            {/*
             * The backend marks free slots and school availability as hidden by
             * default. On a laptop they are a background the eye skips; here
             * they would be four fifths of the list. The toggle names how many
             * rows it is holding back, so "puste dwa tygodnie" and "schowane
             * czterdzieści wolnych godzin" cannot look the same.
             */}
            {hiddenCount > 0 ? (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-2"
                >
                    <Pressable
                        onPress={() => setShowAll((value) => !value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: showAll }}
                        accessibilityLabel={`Pokaż wszystko, ukrytych pozycji: ${hiddenCount}`}
                        className={
                            showAll
                                ? 'min-h-11 justify-center rounded-full border border-primary bg-primary px-4'
                                : 'min-h-11 justify-center rounded-full border border-border px-4'
                        }
                    >
                        <Text
                            className={
                                showAll
                                    ? 'text-sm text-primary-foreground'
                                    : 'text-sm'
                            }
                            weight={showAll ? 'bold' : 'regular'}
                        >
                            {showAll
                                ? 'Tylko moje jazdy'
                                : `Pokaż wszystko (${hiddenCount})`}
                        </Text>
                    </Pressable>
                </ScrollView>
            ) : null}

            <QueryState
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
                        <Text
                            weight="bold"
                            className="bg-background pb-2 pt-4 text-sm"
                        >
                            {formatDayHeader(section.title)}
                        </Text>
                    )}
                    renderItem={({ item }) => (
                        <CalendarRow
                            event={item}
                            chevronColor={colors['muted-foreground']}
                        />
                    )}
                    ItemSeparatorComponent={() => <View className="h-2" />}
                    showsVerticalScrollIndicator={false}
                    onRefresh={calendar.refetch}
                    refreshing={calendar.isRefetching}
                    ListEmptyComponent={
                        <EmptyState
                            icon={CalendarDays}
                            title="Nic w najbliższych dwóch tygodniach"
                            description="Gdy szkoła zaplanuje jazdę albo zaproponuje termin, zobaczysz go tutaj."
                        />
                    }
                />
            </QueryState>
        </Screen>
    );
}

function CalendarRow({
    event,
    chevronColor,
}: {
    event: CalendarEvent;
    chevronColor: string;
}) {
    const courseUuid = getEventCourseUuid(event);

    const card = (
        <Card className="flex-row items-center gap-3">
            <View className="items-center">
                <Text weight="bold" className="text-sm">
                    {event.startTime}
                </Text>
                <Text className="text-xs text-muted-foreground">
                    {event.endTime}
                </Text>
            </View>

            <View className="flex-1 gap-1">
                <Text weight="bold">{event.title}</Text>
                {event.subtitle ? (
                    <Text className="text-sm text-muted-foreground">
                        {event.subtitle}
                    </Text>
                ) : null}
                <Text className="text-xs text-muted-foreground">
                    {[event.schoolName, event.instructorName]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
                {event.statusLabel ? (
                    <Badge variant="secondary">{event.statusLabel}</Badge>
                ) : null}
            </View>

            {courseUuid ? (
                <ChevronRight size={20} color={chevronColor} />
            ) : null}
        </Card>
    );

    // A row with no course is not a door. Making it look tappable would promise
    // a screen that does not exist for a free slot or somebody's own schedule.
    if (!courseUuid) return card;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${event.title}, ${event.startTime}`}
            onPress={() => router.push(`/kurs/${courseUuid}`)}
            className="active:opacity-80"
        >
            {card}
        </Pressable>
    );
}
