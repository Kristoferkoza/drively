import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ShieldOff, UserCog } from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { StaffCard } from '@/features/staff/StaffCard';
import { fetchSchoolStaff } from '@/features/staff/api';
import { canAccessSchoolSection } from '@/lib/permissions/sections';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School staff roster. Concrete route overriding the [section] placeholder for
// the 'kadra' slug. Deep link guarded on the staff section (nav hiding is not
// authorization). Search / role / status filters and pending-request handling
// are later PRs (G03).
export default function SchoolStaffScreen() {
    const { status, activeSchool, refetch } = useActiveSchool();
    const schoolUuid = activeSchool?.uuid;
    const allowed =
        !!activeSchool &&
        canAccessSchoolSection(activeSchool.permissions, 'staff');

    const staff = useQuery({
        queryKey: ['school-staff', schoolUuid],
        queryFn: () => fetchSchoolStaff(schoolUuid as string),
        enabled: !!schoolUuid && allowed,
    });
    useAuthErrorSignOut(staff.error);

    const pendingCount = staff.data?.pendingRequestsCount ?? 0;

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Kadra' }} />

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
                    description="Nie masz uprawnień do listy kadry."
                />
            ) : (
                <QueryState
                    isLoading={staff.isLoading}
                    isError={!!staff.error}
                    onRetry={staff.refetch}
                    errorText="Nie udało się wczytać kadry."
                >
                    <FlatList
                        className="flex-1"
                        data={staff.data?.items ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => <StaffCard member={item} />}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={staff.refetch}
                        refreshing={staff.isRefetching}
                        ListHeaderComponent={
                            pendingCount > 0 ? (
                                <Card className="mb-3 bg-muted">
                                    <Text className="text-sm">
                                        {`Oczekujące prośby o dołączenie: ${pendingCount}`}
                                    </Text>
                                </Card>
                            ) : null
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={UserCog}
                                title="Brak pracowników"
                                description="Ta szkoła nie ma jeszcze żadnych pracowników."
                            />
                        }
                    />
                </QueryState>
            )}
        </Screen>
    );
}
