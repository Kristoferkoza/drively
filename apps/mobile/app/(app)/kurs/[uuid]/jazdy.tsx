import { useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarOff } from 'lucide-react-native';

import { EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { LessonCard } from '@/features/courses/LessonCard';
import { MonthSwitch } from '@/features/courses/MonthSwitch';
import { fetchCourseLessons } from '@/features/courses/api';
import {
    groupLessonsByDay,
    monthOf,
    shiftMonth,
    summariseMonth,
} from '@/features/courses/lessonMonths';
import { formatDayHeader } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The learner's own calendar, one month at a time.
 *
 * A month is the unit the endpoint takes (it caps a range at 31 days) and the
 * unit the learner asks in - "what did I drive in June", "what is left this
 * month". The rolling thirty-day window it replaced could answer neither: it
 * started today, so every past lesson was simply unreachable.
 */
export default function CourseLessonsScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const [month, setMonth] = useState(() => monthOf(new Date()));

    const {
        data: lessons,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid, 'lessons', month.dateFrom],
        queryFn: () => fetchCourseLessons(uuid, month.dateFrom, month.dateTo),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    const sections = useMemo(
        () => (lessons ? groupLessonsByDay(lessons) : []),
        [lessons],
    );

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Jazdy' }} />

            <MonthSwitch
                label={month.label}
                summary={lessons ? summariseMonth(lessons) : ''}
                onPrevious={() =>
                    setMonth((current) => shiftMonth(current, -1))
                }
                onNext={() => setMonth((current) => shiftMonth(current, 1))}
            />

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać jazd."
            >
                {lessons === null ? (
                    <EmptyState
                        icon={CalendarOff}
                        title="Kalendarz niedostępny"
                        description="Grafik jazd pojawi się, gdy szkoła przypisze Ci instruktora."
                    />
                ) : (
                    <SectionList
                        className="flex-1"
                        sections={sections}
                        keyExtractor={(lesson) => lesson.uuid}
                        renderItem={({ item }) => <LessonCard lesson={item} />}
                        renderSectionHeader={({ section }) => (
                            <Text weight="bold" className="pb-2 pt-4 text-sm">
                                {formatDayHeader(section.date)}
                            </Text>
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        stickySectionHeadersEnabled={false}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={
                            <EmptyState
                                icon={CalendarOff}
                                title="Brak jazd"
                                description="W tym miesiącu nie masz żadnej jazdy. Przewiń do innego miesiąca albo umów kolejną ze szkołą."
                            />
                        }
                    />
                )}
            </QueryState>
        </Screen>
    );
}
