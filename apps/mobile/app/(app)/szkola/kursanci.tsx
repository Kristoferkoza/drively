import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StudentCard } from '@/features/students/StudentCard';
import { fetchSchoolStudents } from '@/features/students/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School learner roster. Concrete route overriding the [section] placeholder for
// the 'kursanci' slug. Deep link guarded on the students section. Search /
// status / sort filters and the learner detail card are later PRs (E02+).
export default function SchoolStudentsScreen() {
    const access = useSchoolAccess('students:view');
    const schoolUuid = access.schoolUuid;

    const students = useQuery({
        queryKey: ['school-students', schoolUuid],
        queryFn: () => fetchSchoolStudents(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(students.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Kursanci' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy kursantów."
            >
                <QueryState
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
                            <EmptyState
                                icon={Users}
                                title="Brak kursantów"
                                description="Ta szkoła nie ma jeszcze żadnych kursantów."
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
