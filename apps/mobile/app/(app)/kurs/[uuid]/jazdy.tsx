import { useEffect, useMemo } from 'react';
import { ActivityIndicator, SectionList, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarOff } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { LessonCard } from '@/features/courses/LessonCard';
import { fetchCourseLessons, type CourseLesson } from '@/features/courses/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { formatDayHeader } from '@/lib/date';

export default function CourseLessonsScreen() {
    const { signOut } = useSession();
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    const {
        data: lessons,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid, 'lessons'],
        queryFn: () => fetchCourseLessons(uuid),
        enabled: Boolean(uuid),
    });

    // Unrecoverable auth (refresh expired/blacklisted) -> back to the login screen.
    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);

    const sections = useMemo(
        () => (lessons ? groupByDay(lessons) : []),
        [lessons],
    );

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']} className="p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Jazdy' }} />

            {isLoading ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać jazd.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => refetch()}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : lessons === null ? (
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
                            description="Nie masz zaplanowanych jazd w najbliższym miesiącu."
                        />
                    }
                />
            )}
        </Screen>
    );
}

// Group lessons into day sections, days ascending and lessons by start time.
function groupByDay(
    lessons: CourseLesson[],
): { date: string; data: CourseLesson[] }[] {
    const byDay = new Map<string, CourseLesson[]>();
    for (const lesson of lessons) {
        const day = byDay.get(lesson.date) ?? [];
        day.push(lesson);
        byDay.set(lesson.date, day);
    }
    return [...byDay.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({
            date,
            data: data.sort((x, y) => x.startTime.localeCompare(y.startTime)),
        }));
}
