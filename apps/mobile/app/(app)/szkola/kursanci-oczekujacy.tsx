import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { UserCheck } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { WaitingStudentCard } from '@/features/students/WaitingStudentCard';
import { fetchSchoolStudentsWaitingInstructor } from '@/features/students/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * Learners who are active and still have nobody to drive with (L26-MOB-C01).
 *
 * The only screen in the school area that answers "who is stuck". The roster
 * shows everybody and sorts by name, so a learner waiting three weeks sits
 * between two who started yesterday and is invisible until somebody complains.
 *
 * Guarded on `students:manage`, not `students:view`: this is the queue somebody
 * acts on, and the web panel gates it the same way.
 */
export default function SchoolWaitingStudentsScreen() {
    const access = useSchoolAccess('students:manage');
    const schoolUuid = access.schoolUuid;

    const waiting = useQuery({
        queryKey: ['school-students-waiting', schoolUuid],
        queryFn: () =>
            fetchSchoolStudentsWaitingInstructor(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(waiting.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Kolejka do instruktora' }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do kolejki kursantów."
            >
                <QueryState
                    isLoading={waiting.isLoading}
                    isError={!!waiting.error}
                    onRetry={waiting.refetch}
                    errorText="Nie udało się wczytać kolejki."
                >
                    <FlatList
                        className="flex-1"
                        data={waiting.data?.items ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => (
                            <WaitingStudentCard
                                student={item}
                                onPress={() =>
                                    router.push(`/szkola/kursant/${item.uuid}`)
                                }
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={waiting.refetch}
                        refreshing={waiting.isRefetching}
                        ListHeaderComponent={
                            waiting.data?.items.length ? (
                                <Text className="pb-3 text-sm text-muted-foreground">
                                    Najdłużej czekający są na górze. Przypisanie
                                    instruktora zrobisz w panelu na komputerze.
                                </Text>
                            ) : null
                        }
                        ListFooterComponent={
                            <ListTruncationNotice
                                shown={waiting.data?.items.length ?? 0}
                                total={waiting.data?.totalCount ?? 0}
                                nouns={{
                                    one: 'kursanta',
                                    few: 'kursantów',
                                    many: 'kursantów',
                                }}
                            />
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={UserCheck}
                                title="Nikt nie czeka"
                                description="Każdy aktywny kursant ma przypisanego instruktora."
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
