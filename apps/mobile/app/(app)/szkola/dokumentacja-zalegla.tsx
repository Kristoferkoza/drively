import { useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { FileCheck2 } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { OutstandingDocumentationRow } from '@/features/documentation/OutstandingDocumentationRow';
import {
    fetchOutstandingDocumentation,
    type OutstandingDueLevel,
} from '@/features/documentation/api';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const FILTERS: { value: OutstandingDueLevel; label: string }[] = [
    { value: null, label: 'Wszystkie' },
    { value: 'INSTRUCTOR_OVERDUE', label: 'Po terminie' },
    { value: 'MANAGER_ESCALATION', label: 'Eskalacja' },
];

/**
 * What is left to sign before the day is over (L26-MOB-C01 slice 3/3).
 *
 * The lesson list answers "what did I drive"; this one answers "what is not
 * finished", which is the question that decides whether an instructor can put
 * the phone away. The backend already scopes it: somebody who only teaches
 * sees their own lessons, not the school's whole roll of learner names.
 *
 * A row opens the documentation of that lesson, where signing happens. The
 * queue itself changes nothing, and that is on purpose: it is a list of doors,
 * not a place to sign in bulk.
 */
export default function OutstandingDocumentationScreen() {
    const access = useSchoolAccess('lessons:view');
    const schoolUuid = access.schoolUuid;
    const [dueLevel, setDueLevel] = useState<OutstandingDueLevel>(null);

    const outstanding = useQuery({
        queryKey: ['school-documentation-outstanding', schoolUuid, dueLevel],
        queryFn: () =>
            fetchOutstandingDocumentation(schoolUuid as string, dueLevel),
        enabled: !!schoolUuid,
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(outstanding.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Do uzupełnienia' }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do dokumentacji jazd."
            >
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-2"
                >
                    {FILTERS.map((filter) => {
                        const selected = filter.value === dueLevel;
                        return (
                            <Pressable
                                key={filter.label}
                                onPress={() => setDueLevel(filter.value)}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                accessibilityLabel={filter.label}
                                className={
                                    selected
                                        ? 'min-h-11 justify-center rounded-full border border-primary bg-primary px-4'
                                        : 'min-h-11 justify-center rounded-full border border-border px-4'
                                }
                            >
                                <Text
                                    className={
                                        selected
                                            ? 'text-sm text-primary-foreground'
                                            : 'text-sm'
                                    }
                                    weight={selected ? 'bold' : 'regular'}
                                >
                                    {filter.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                <QueryState
                    isLoading={outstanding.isLoading}
                    isError={!!outstanding.error}
                    onRetry={outstanding.refetch}
                    errorText="Nie udało się wczytać dokumentacji."
                >
                    <FlatList
                        className="flex-1"
                        data={outstanding.data?.results ?? []}
                        keyExtractor={(item) => item.lesson_uuid}
                        renderItem={({ item }) => (
                            <OutstandingDocumentationRow
                                entry={item}
                                onPress={() =>
                                    router.push(
                                        `/szkola/dokumentacja/${item.lesson_uuid}`,
                                    )
                                }
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={outstanding.refetch}
                        refreshing={outstanding.isRefetching}
                        ListFooterComponent={
                            <ListTruncationNotice
                                shown={outstanding.data?.results.length ?? 0}
                                total={outstanding.data?.count ?? 0}
                                nouns={{
                                    one: 'wpisu',
                                    few: 'wpisów',
                                    many: 'wpisów',
                                }}
                            />
                        }
                        ListEmptyComponent={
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
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
