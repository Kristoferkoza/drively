import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    ShieldOff,
} from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    addDays,
    formatWeekRange,
    groupEventsByDay,
    startOfWeek,
    toISODate,
} from '@/features/schoolWork/calendarAgenda';
import {
    fetchSchoolCalendarRange,
    type CalendarEvent,
} from '@/features/schoolWork/calendarApi';
import { formatDayHeader } from '@/lib/date';
import { hasCapability } from '@/lib/permissions/capabilities';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

// tone (primary/secondary/success/warning/destructive/muted) -> token color key.
// Unknown tones fall back to neutral so a new backend tone never breaks the row.
const TONE_COLOR: Record<string, keyof ThemeColors> = {
    primary: 'primary',
    secondary: 'secondary',
    success: 'success',
    warning: 'warning',
    destructive: 'destructive',
    muted: 'muted-foreground',
};

// Instructor week agenda. The backend returns the caller's own calendar (a pure
// instructor) or a default instructor's (a manager who can view all); the
// instructor picker is a later PR. A deep link still guards on the lessons
// section, since hiding the nav entry is not authorization.
export default function SchoolLessonsCalendarScreen() {
    const { status, activeSchool, refetch } = useActiveSchool();
    const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));

    const schoolUuid = activeSchool?.uuid;
    const dateFrom = toISODate(weekStart);
    const dateTo = toISODate(addDays(weekStart, 6));
    const allowed =
        !!activeSchool &&
        hasCapability(activeSchool.capabilities, 'lessons:view');

    const calendar = useQuery({
        queryKey: ['school-calendar', schoolUuid, dateFrom],
        queryFn: () =>
            fetchSchoolCalendarRange(schoolUuid as string, dateFrom, dateTo),
        enabled: !!schoolUuid && allowed,
    });
    useAuthErrorSignOut(calendar.error);

    const days = calendar.data ? groupEventsByDay(calendar.data.events) : [];

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Zajęcia' }} />

            {status === 'loading' ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : status === 'error' ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać danych szkoły.
                    </Text>
                    <Button variant="outline" size="sm" onPress={refetch}>
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : !activeSchool ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak szkoły"
                    description="Nie pracujesz obecnie w żadnej szkole."
                />
            ) : !allowed ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak dostępu"
                    description="Nie masz uprawnień do kalendarza zajęć."
                />
            ) : (
                <>
                    <View className="flex-row items-center justify-between">
                        <WeekButton
                            label="Poprzedni tydzień"
                            icon={ChevronLeft}
                            onPress={() =>
                                setWeekStart((week) => addDays(week, -7))
                            }
                        />
                        <Text weight="bold" className="text-sm">
                            {formatWeekRange(weekStart)}
                        </Text>
                        <WeekButton
                            label="Następny tydzień"
                            icon={ChevronRight}
                            onPress={() =>
                                setWeekStart((week) => addDays(week, 7))
                            }
                        />
                    </View>

                    <QueryState
                        isLoading={calendar.isLoading}
                        isError={!!calendar.error}
                        onRetry={calendar.refetch}
                        errorText="Nie udało się wczytać kalendarza."
                    >
                        {days.length === 0 ? (
                            <EmptyState
                                icon={CalendarDays}
                                title="Brak wydarzeń"
                                description="W tym tygodniu nie masz zaplanowanych jazd ani wydarzeń."
                            />
                        ) : (
                            <View className="gap-5">
                                {days.map((day) => (
                                    <View key={day.date} className="gap-2">
                                        <Text
                                            weight="bold"
                                            className="text-sm uppercase text-muted-foreground"
                                        >
                                            {formatDayHeader(day.date)}
                                        </Text>
                                        {day.events.map((event, index) => (
                                            <EventRow
                                                key={`${event.type}-${event.uuid}-${index}`}
                                                event={event}
                                            />
                                        ))}
                                    </View>
                                ))}
                            </View>
                        )}
                    </QueryState>
                </>
            )}
        </Screen>
    );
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
            className="h-11 w-11 items-center justify-center rounded-lg border border-border active:bg-muted"
        >
            <Icon size={20} color={colors.foreground} />
        </Pressable>
    );
}

function EventRow({ event }: { event: CalendarEvent }) {
    const colors = useThemeColors();
    const tone = colors[TONE_COLOR[event.tone] ?? 'muted-foreground'];
    // Only a lesson has a detail screen. Free slots, availability blocks and
    // unavailability are calendar background - making them look tappable would
    // promise a screen that does not exist.
    const lessonUuid =
        event.type === 'lesson' && event.uuid ? event.uuid : null;

    const card = (
        <Card className="flex-row items-stretch gap-3">
            <View
                className="w-1 rounded-full"
                style={{ backgroundColor: tone }}
            />
            <View className="items-center">
                <Text weight="bold" className="text-sm">
                    {event.startTime}
                </Text>
                <Text className="text-xs text-muted-foreground">
                    {event.endTime}
                </Text>
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{event.title}</Text>
                {event.subtitle ? (
                    <Text className="text-sm text-muted-foreground">
                        {event.subtitle}
                    </Text>
                ) : null}
                {event.statusLabel ? (
                    <Text className="text-xs" style={{ color: tone }}>
                        {event.statusLabel}
                    </Text>
                ) : null}
            </View>
            {lessonUuid ? (
                <View className="justify-center">
                    <ChevronRight
                        size={20}
                        color={colors['muted-foreground']}
                    />
                </View>
            ) : null}
        </Card>
    );

    if (!lessonUuid) return card;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Jazda ${event.startTime}, ${event.title}`}
            onPress={() => router.push(`/szkola/jazda/${lessonUuid}`)}
            className="active:opacity-70"
        >
            {card}
        </Pressable>
    );
}
