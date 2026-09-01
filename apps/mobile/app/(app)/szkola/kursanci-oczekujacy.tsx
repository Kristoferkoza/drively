import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { UserCheck } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { WaitingStudentRow } from '@/features/students/WaitingStudentRow';
import { fetchSchoolStudentsWaitingInstructor } from '@/features/students/api';
import { cn } from '@/lib/cn';
import { plural } from '@/lib/plural';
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

    const items = waiting.data?.items ?? [];
    // The list arrives longest-waiting first, so the worst case is the first
    // row: the number the header exists to carry.
    const longest = items[0]?.waitingDays ?? 0;

    return (
        <Screen
            edges={['bottom']}
            className={cn(
                (access.status !== 'ready' || !access.allowed) && 'px-5 pt-4',
            )}
        >
            <Stack.Screen options={{ title: 'Kolejka do instruktora' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do kolejki kursantów."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Kolejka do instruktora"
                    stats={
                        waiting.data && items.length > 0
                            ? [
                                  {
                                      label: 'Czeka',
                                      value: String(
                                          waiting.data.totalCount ||
                                              items.length,
                                      ),
                                  },
                                  {
                                      label: 'Najdłużej',
                                      value: `${longest} ${plural(
                                          longest,
                                          'dzień',
                                          'dni',
                                          'dni',
                                      )}`,
                                  },
                              ]
                            : []
                    }
                />

                <View
                    className={cn(
                        'flex-1',
                        (waiting.isLoading || !!waiting.error) && 'px-5 pt-4',
                    )}
                >
                    <QueryState
                        isLoading={waiting.isLoading}
                        isError={!!waiting.error}
                        onRetry={waiting.refetch}
                        errorText="Nie udało się wczytać kolejki."
                    >
                        <FlatList
                            className="flex-1"
                            data={items}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item, index }) => (
                                <WaitingStudentRow
                                    student={item}
                                    first={index === 0}
                                    last={index === items.length - 1}
                                    onPress={() =>
                                        router.push(
                                            `/szkola/kursant/${item.uuid}`,
                                        )
                                    }
                                />
                            )}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 24 }}
                            onRefresh={waiting.refetch}
                            refreshing={waiting.isRefetching}
                            ListHeaderComponent={
                                items.length > 0 ? (
                                    <Text className="px-5 pt-4 text-caption text-muted-foreground">
                                        Najdłużej czekający są na górze.
                                        Przypisanie instruktora zrobisz w panelu
                                        na komputerze.
                                    </Text>
                                ) : null
                            }
                            ListFooterComponent={
                                <View className="px-5">
                                    <ListTruncationNotice
                                        shown={items.length}
                                        total={waiting.data?.totalCount ?? 0}
                                        nouns={{
                                            one: 'kursanta',
                                            few: 'kursantów',
                                            many: 'kursantów',
                                        }}
                                    />
                                </View>
                            }
                            ListEmptyComponent={
                                <View className="px-5 pt-6">
                                    <EmptyState
                                        icon={UserCheck}
                                        title="Nikt nie czeka"
                                        description="Każdy aktywny kursant ma przypisanego instruktora."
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
