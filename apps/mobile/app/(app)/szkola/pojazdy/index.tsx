import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Car } from 'lucide-react-native';

import { EmptyState, QueryState, Screen } from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { VehicleCard } from '@/features/vehicles/VehicleCard';
import { fetchSchoolVehicles } from '@/features/vehicles/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School vehicle fleet. Concrete route overriding the [section] placeholder for
// the 'pojazdy' slug. Deep link guarded on the vehicles section. Tapping a
// vehicle opens its detail (G06). Filters and add/edit/service are later PRs.
export default function SchoolVehiclesScreen() {
    const access = useSchoolAccess('vehicles:view');
    const schoolUuid = access.schoolUuid;

    const vehicles = useQuery({
        queryKey: ['school-vehicles', schoolUuid],
        queryFn: () => fetchSchoolVehicles(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(vehicles.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Pojazdy' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy pojazdów."
            >
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję flotę"
                    isLoading={vehicles.isLoading}
                    isError={!!vehicles.error}
                    onRetry={vehicles.refetch}
                    errorText="Nie udało się wczytać pojazdów."
                >
                    <FlatList
                        className="flex-1"
                        data={vehicles.data ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => (
                            <VehicleCard
                                vehicle={item}
                                onPress={() =>
                                    router.push(`/szkola/pojazdy/${item.uuid}`)
                                }
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={vehicles.refetch}
                        refreshing={vehicles.isRefetching}
                        ListEmptyComponent={
                            <EmptyState
                                icon={Car}
                                title="Brak pojazdów"
                                description="Ta szkoła nie ma jeszcze żadnych pojazdów."
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
