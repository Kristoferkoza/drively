import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ShieldOff, Users } from 'lucide-react-native';

import { Button, EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { StudentCard } from '@/features/students/StudentCard';
import { fetchSchoolStudents } from '@/features/students/api';
import { canAccessSchoolSection } from '@/lib/permissions/sections';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School learner roster. Concrete route overriding the [section] placeholder for
// the 'kursanci' slug. Deep link guarded on the students section. Search /
// status / sort filters and the learner detail card are later PRs (E02+).
export default function SchoolStudentsScreen() {
    const { status, activeSchool, refetch } = useActiveSchool();
    const schoolUuid = activeSchool?.uuid;
    const allowed =
        !!activeSchool &&
        canAccessSchoolSection(activeSchool.permissions, 'students');

    const students = useQuery({
        queryKey: ['school-students', schoolUuid],
        queryFn: () => fetchSchoolStudents(schoolUuid as string),
        enabled: !!schoolUuid && allowed,
    });
    useAuthErrorSignOut(students.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Kursanci' }} />

            {status === 'loading' ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : status === 'error' ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać danych szkoły.
                    </Text>
                    <Button variant="outline" size="sm" onPress={refetch}>
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : !activeSchool ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak szkoły"
                    description="Nie pracujesz obecnie w żadnej szkole."
                />
            ) : !allowed ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak dostępu"
                    description="Nie masz uprawnień do listy kursantów."
                />
            ) : (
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
                            <StudentCard student={item} />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={students.refetch}
                        refreshing={students.isRefetching}
                        ListEmptyComponent={
                            <EmptyState
                                icon={Users}
                                title="Brak kursantów"
                                description="Ta szkoła nie ma jeszcze żadnych kursantów."
                            />
                        }
                    />
                </QueryState>
            )}
        </Screen>
    );
}
