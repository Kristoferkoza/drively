import { useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { UserCheck, Users } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    NavRow,
    QueryState,
    Screen,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StudentCard } from '@/features/students/StudentCard';
import { StudentListFilters } from '@/features/students/StudentListFilters';
import {
    fetchSchoolStudents,
    type StudentListFilters as Filters,
} from '@/features/students/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School learner roster. Concrete route overriding the [section] placeholder for
// the 'kursanci' slug. Deep link guarded on the students section.
export default function SchoolStudentsScreen() {
    const access = useSchoolAccess('students:view');
    const manageAccess = useSchoolAccess('students:manage');
    const canManage = manageAccess.allowed;
    const schoolUuid = access.schoolUuid;
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [status, setStatus] = useState<Filters['status']>(undefined);

    // Typing a name sends one request per pause, not per keystroke.
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(timer);
    }, [search]);

    const students = useQuery({
        queryKey: ['school-students', schoolUuid, debouncedSearch, status],
        queryFn: () =>
            fetchSchoolStudents(schoolUuid as string, {
                search: debouncedSearch,
                status,
            }),
        enabled: !!schoolUuid,
        // The loaded page stays on screen while a narrower one arrives, so the
        // list does not blink to a spinner at every pause in typing.
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(students.error);

    const hasFilters = !!debouncedSearch || !!status;

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Kursanci' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy kursantów."
            >
                {/*
                 * Only for somebody who can act on the queue. Showing the way
                 * in to a screen that answers "nie masz uprawnień" is worse
                 * than not showing it (L26-MOB-C01).
                 */}
                {canManage && (
                    <NavRow
                        icon={UserCheck}
                        label="Kolejka do instruktora"
                        description="Kursanci bez przypisanego instruktora"
                        onPress={() =>
                            router.push('/szkola/kursanci-oczekujacy')
                        }
                    />
                )}

                <StudentListFilters
                    search={search}
                    status={status}
                    onSearchChange={setSearch}
                    onStatusChange={setStatus}
                />

                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję kursantów"
                    isLoading={students.isLoading}
                    isError={!!students.error}
                    onRetry={students.refetch}
                    errorText="Nie udało się wczytać kursantów."
                >
                    <FlatList
                        className="flex-1"
                        data={students.data?.items ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => (
                            <StudentCard
                                student={item}
                                onPress={() =>
                                    router.push(`/szkola/kursant/${item.uuid}`)
                                }
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={students.refetch}
                        refreshing={students.isRefetching}
                        ListFooterComponent={
                            <ListTruncationNotice
                                shown={students.data?.items.length ?? 0}
                                total={students.data?.totalCount ?? 0}
                                nouns={{
                                    one: 'kursanta',
                                    few: 'kursantów',
                                    many: 'kursantów',
                                }}
                            />
                        }
                        ListEmptyComponent={
                            // An empty roster and an empty result are two
                            // different facts, and only one of them is fixed by
                            // clearing a filter.
                            <EmptyState
                                icon={Users}
                                title={
                                    hasFilters
                                        ? 'Brak wyników'
                                        : 'Brak kursantów'
                                }
                                description={
                                    hasFilters
                                        ? 'Żaden kursant nie pasuje do wyszukiwania. Zmień frazę albo wybierz „Wszyscy".'
                                        : 'Ta szkoła nie ma jeszcze żadnych kursantów.'
                                }
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
