import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { FileCheck2 } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    ScreenHeader,
    Tabs,
    rowPosition,
} from '@/components/ui';
import { OutstandingDocumentationRow } from '@/features/documentation/OutstandingDocumentationRow';
import {
    fetchOutstandingDocumentation,
    type OutstandingDueFilter,
} from '@/features/documentation/api';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { cn } from '@/lib/cn';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';

const FILTERS: { value: OutstandingDueFilter | null; label: string }[] = [
    { value: null, label: 'Wszystkie' },
    { value: 'OVERDUE', label: 'Wszystkie po terminie' },
    { value: 'INSTRUCTOR_OVERDUE', label: 'Po terminie' },
    { value: 'MANAGER_ESCALATION', label: 'Eskalacja do kierownika' },
];

/** A list of doors, not a place to sign in bulk: the queue itself changes nothing. */
export default function OutstandingDocumentationScreen() {
    const access = useSchoolAccess('lessons:view');
    const schoolUuid = access.schoolUuid;
    const [dueLevel, setDueLevel] = useState<OutstandingDueFilter | null>(null);

    const outstanding = useQuery({
        queryKey: keys.documentation.outstanding(schoolUuid, dueLevel),
        queryFn: () =>
            fetchOutstandingDocumentation(schoolUuid as string, dueLevel),
        enabled: !!schoolUuid,
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(outstanding.error);

    const items = outstanding.data?.results ?? [];

    return (
        <Screen
            edges={['bottom']}
            className={cn(
                (access.status !== 'ready' || !access.allowed) && 'px-5 pt-4',
            )}
        >
            <Stack.Screen options={{ title: 'Do uzupełnienia' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do dokumentacji jazd."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Do uzupełnienia"
                    stats={
                        outstanding.data
                            ? [
                                  {
                                      label: 'Wpisy',
                                      value: String(outstanding.data.count),
                                  },
                              ]
                            : []
                    }
                />

                {/* Tabs, as on the office inbox and the lesson list: the same
                    job deserves the same shape on every screen. */}
                {/* `null` is the API's word for "no filter" and Tabs speaks in
                    strings, so the two meet at 'all' here rather than pushing
                    a nullable into a shared primitive. */}
                <Tabs
                    value={dueLevel ?? 'all'}
                    onChange={(value) =>
                        setDueLevel(
                            value === 'all'
                                ? null
                                : (value as OutstandingDueFilter),
                        )
                    }
                    options={FILTERS.map((filter) => ({
                        value: filter.value ?? 'all',
                        label: filter.label,
                    }))}
                />

                <View
                    className={cn(
                        'flex-1',
                        (outstanding.isLoading || !!outstanding.error) &&
                            'px-5 pt-4',
                    )}
                >
                    <QueryState
                        isLoading={outstanding.isLoading}
                        isError={!!outstanding.error}
                        onRetry={outstanding.refetch}
                        errorText="Nie udało się wczytać dokumentacji."
                    >
                        <FlatList
                            className="flex-1"
                            data={items}
                            keyExtractor={(item) => item.lesson_uuid}
                            renderItem={({ item, index }) => (
                                <OutstandingDocumentationRow
                                    entry={item}
                                    first={index === 0}
                                    last={rowPosition(index, items).last}
                                    onPress={() =>
                                        router.push(
                                            schoolRoutes.documentation.format({
                                                uuid: item.lesson_uuid,
                                            }),
                                        )
                                    }
                                />
                            )}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 24 }}
                            onRefresh={outstanding.refetch}
                            refreshing={outstanding.isRefetching}
                            ListFooterComponent={
                                <View className="px-5">
                                    <ListTruncationNotice
                                        shown={items.length}
                                        total={outstanding.data?.count ?? 0}
                                        nouns={{
                                            one: 'wpisu',
                                            few: 'wpisów',
                                            many: 'wpisów',
                                        }}
                                    />
                                </View>
                            }
                            ListEmptyComponent={
                                <View className="px-5 pt-6">
                                    <EmptyState
                                        icon={FileCheck2}
                                        title={
                                            dueLevel
                                                ? 'Nic w tym stanie'
                                                : 'Wszystko podpisane'
                                        }
                                        description={
                                            dueLevel
                                                ? 'Żaden wpis nie jest jeszcze na tym poziomie zaległości.'
                                                : 'Nie ma jazd czekających na dokumentację.'
                                        }
                                    />
                                </View>
                            }
                        />
                    </QueryState>
                </View>
            </SchoolGate>
        </Screen>
    );
}
