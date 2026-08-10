import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, FileCheck2 } from 'lucide-react-native';

import { EmptyState, NavRow, QueryState, Screen, Text } from '@/components/ui';
import { LessonFilterChips } from '@/features/lessons/LessonFilterChips';
import { LessonListRow } from '@/features/lessons/LessonListRow';
import {
    getLessonFilter,
    type LessonFilterKey,
} from '@/features/lessons/lessonFilters';
import { fetchSchoolLessons } from '@/features/lessons/listApi';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The instructor's lesson list, opening on what is unfinished.
 *
 * The week agenda answers "what is my Thursday"; this answers "what still needs
 * me". They are different questions, which is why the outstanding queue is the
 * default filter here rather than a corner of the calendar. Rows open the
 * lesson detail, where the closing actually happens.
 *
 * Scoping is the backend's: a member who only teaches sees their own lessons.
 */
export default function SchoolLessonListScreen() {
    const access = useSchoolAccess('lessons:view');
    const schoolUuid = access.schoolUuid;
    const [filterKey, setFilterKey] = useState<LessonFilterKey>('settlement');
    const filter = getLessonFilter(filterKey);

    const lessons = useQuery({
        queryKey: ['school-lesson-list', schoolUuid, filterKey],
        queryFn: () => fetchSchoolLessons(schoolUuid as string, filter.query),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(lessons.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Jazdy' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy jazd."
            >
                <>
                    {/*
                     * Closing a lesson and signing its paperwork are two halves
                     * of the same evening, and until now the second half had no
                     * way in from the phone (L26-MOB-C01).
                     */}
                    <NavRow
                        icon={FileCheck2}
                        label="Do uzupełnienia"
                        description="Dokumentacja jazd czekająca na podpis"
                        onPress={() =>
                            router.push('/szkola/dokumentacja-zalegla')
                        }
                    />

                    <LessonFilterChips
                        active={filterKey}
                        onChange={setFilterKey}
                    />

                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję jazdy"
                        isLoading={lessons.isLoading}
                        isError={!!lessons.error}
                        onRetry={lessons.refetch}
                        errorText="Nie udało się wczytać jazd."
                    >
                        <FlatList
                            className="flex-1"
                            data={lessons.data?.items ?? []}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item }) => (
                                <LessonListRow lesson={item} />
                            )}
                            ItemSeparatorComponent={() => (
                                <View className="h-3" />
                            )}
                            showsVerticalScrollIndicator={false}
                            onRefresh={lessons.refetch}
                            refreshing={lessons.isRefetching}
                            ListHeaderComponent={
                                <TotalCount
                                    shown={lessons.data?.items.length ?? 0}
                                    total={lessons.data?.totalCount ?? 0}
                                />
                            }
                            ListEmptyComponent={
                                <EmptyState
                                    icon={CalendarCheck}
                                    title={filter.emptyTitle}
                                    description={filter.emptyDescription}
                                />
                            }
                        />
                    </QueryState>
                </>
            </SchoolGate>
        </Screen>
    );
}

/**
 * Says out loud when the list is truncated.
 *
 * The request caps at 50 rows. Showing 50 of 120 without a word would read as
 * "you have 50", which is exactly the kind of silent cap that makes an
 * outstanding queue untrustworthy.
 */
function TotalCount({ shown, total }: { shown: number; total: number }) {
    if (shown === 0 || shown === total) return null;

    return (
        <Text className="pb-3 text-sm text-muted-foreground">
            {`Pokazano ${shown} z ${total}. Rozlicz najstarsze, żeby zobaczyć resztę.`}
        </Text>
    );
}
