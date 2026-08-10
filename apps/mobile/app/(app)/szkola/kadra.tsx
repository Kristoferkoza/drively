import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { UserCog } from 'lucide-react-native';

import {
    Card,
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StaffCard } from '@/features/staff/StaffCard';
import { fetchSchoolStaff } from '@/features/staff/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School staff roster. Concrete route overriding the [section] placeholder for
// the 'kadra' slug. Deep link guarded on the staff section (nav hiding is not
// authorization). Search / role / status filters and pending-request handling
// are later PRs (G03).
export default function SchoolStaffScreen() {
    const access = useSchoolAccess('staff:view');
    const schoolUuid = access.schoolUuid;

    const staff = useQuery({
        queryKey: ['school-staff', schoolUuid],
        queryFn: () => fetchSchoolStaff(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(staff.error);

    const pendingCount = staff.data?.pendingRequestsCount ?? 0;

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Kadra' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy kadry."
            >
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję zespół szkoły"
                    isLoading={staff.isLoading}
                    isError={!!staff.error}
                    onRetry={staff.refetch}
                    errorText="Nie udało się wczytać kadry."
                >
                    <FlatList
                        className="flex-1"
                        data={staff.data?.items ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => (
                            <StaffCard
                                member={item}
                                onPress={() =>
                                    router.push(
                                        `/szkola/pracownik/${item.uuid}`,
                                    )
                                }
                            />
                        )}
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
                        ListFooterComponent={
                            <ListTruncationNotice
                                shown={staff.data?.items.length ?? 0}
                                total={staff.data?.totalCount ?? 0}
                                nouns={{
                                    one: 'osoby',
                                    few: 'osób',
                                    many: 'osób',
                                }}
                            />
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
            </SchoolGate>
        </Screen>
    );
}
