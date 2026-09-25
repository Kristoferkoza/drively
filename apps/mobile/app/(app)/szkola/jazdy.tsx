import { useState } from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, FileCheck2 } from 'lucide-react-native';

import {
    EmptyState,
    Group,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    Tabs,
    Text,
} from '@/components/ui';
import {
    describeDocumentationBacklog,
    fetchDocumentationBacklog,
} from '@/features/documentation/backlog';
import { LessonListRow } from '@/features/lessons/LessonListRow';
import {
    LESSON_FILTERS,
    getLessonFilter,
    type LessonFilterKey,
} from '@/features/lessons/lessonFilters';
import { fetchSchoolLessons } from '@/features/lessons/listApi';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';

/** The week agenda answers what my Thursday is; this answers what still needs me. */
export default function SchoolLessonListScreen() {
    const access = useSchoolAccess('lessons:view');
    const schoolUuid = access.schoolUuid;
    const [filterKey, setFilterKey] = useState<LessonFilterKey>('settlement');
    const filter = getLessonFilter(filterKey);

    const lessons = useQuery({
        queryKey: keys.lessons.list(schoolUuid, filterKey),
        queryFn: () => fetchSchoolLessons(schoolUuid as string, filter.query),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(lessons.error);

    const backlog = useQuery({
        queryKey: keys.documentation.backlog,
        queryFn: fetchDocumentationBacklog,
        enabled: !!schoolUuid,
    });
    const schoolBacklog = backlog.data?.find(
        (entry) => entry.schoolUuid === schoolUuid,
    );

    const items = lessons.data?.items ?? [];
    const total = lessons.data?.totalCount ?? 0;

    // `refetch` ignores a query's `enabled`, and this gesture sits on the Screen,
    // which wraps the gate, so it is wired only once there is a school to ask about.
    const refresh = schoolUuid ? () => lessons.refetch() : undefined;

    return (
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refresh}>
            <Stack.Screen options={{ title: 'Jazdy' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy jazd."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title={filter.label}
                    stats={
                        lessons.data
                            ? [{ label: 'Jazdy', value: String(total) }]
                            : []
                    }
                />

                {/* The same shape the office inbox uses for the same job, so a
                    filter reads as a filter on both screens rather than as
                    pills here and tabs there. */}
                <Tabs
                    value={filterKey}
                    onChange={setFilterKey}
                    options={LESSON_FILTERS.map((option) => ({
                        value: option.key,
                        label: option.label,
                    }))}
                />

                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję jazdy"
                    isLoading={lessons.isLoading}
                    isError={!!lessons.error}
                    onRetry={lessons.refetch}
                    errorText="Nie udało się wczytać jazd."
                >
                    {items.length > 0 ? (
                        <>
                            <TotalCount shown={items.length} total={total} />

                            <Group>
                                {items.map((lesson, index) => (
                                    <LessonListRow
                                        key={lesson.uuid}
                                        lesson={lesson}
                                        last={index === items.length - 1}
                                    />
                                ))}
                            </Group>
                        </>
                    ) : (
                        <View className="px-5 pt-6">
                            <EmptyState
                                icon={CalendarCheck}
                                title={filter.emptyTitle}
                                description={filter.emptyDescription}
                            />
                        </View>
                    )}
                </QueryState>

                {/*
                 * Closing a lesson and signing its paperwork are two halves of
                 * the same evening, and until now the second half had no way in
                 * from the phone. It sits under the list rather
                 * than above it: the list is what this screen is for, and a
                 * door placed before it pushed the first lesson off the fold.
                 */}
                <Group>
                    <NavRow
                        icon={FileCheck2}
                        label="Do uzupełnienia"
                        description={describeDocumentationBacklog(
                            schoolBacklog,
                        )}
                        onPress={() =>
                            router.push(
                                schoolRoutes.overdueDocumentation.format(),
                            )
                        }
                        last
                    />
                </Group>
            </SchoolGate>
        </Screen>
    );
}

/** The request caps at 50 rows, and a silent cap makes an outstanding queue untrustworthy. */
function TotalCount({ shown, total }: { shown: number; total: number }) {
    if (shown === 0 || shown === total) return null;

    return (
        <Text className="px-5 pt-4 text-dense text-muted-foreground">
            {`Pokazano ${shown} z ${total}. Rozlicz najstarsze, żeby zobaczyć resztę.`}
        </Text>
    );
}
