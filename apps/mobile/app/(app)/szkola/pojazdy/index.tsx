import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Car, ShieldOff } from 'lucide-react-native';

import { Button, EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { VehicleCard } from '@/features/vehicles/VehicleCard';
import { fetchSchoolVehicles } from '@/features/vehicles/api';
import { canAccessSchoolSection } from '@/lib/permissions/sections';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School vehicle fleet. Concrete route overriding the [section] placeholder for
// the 'pojazdy' slug. Deep link guarded on the vehicles section. Tapping a
// vehicle opens its detail (G06). Filters and add/edit/service are later PRs.
export default function SchoolVehiclesScreen() {
    const { status, activeSchool, refetch } = useActiveSchool();
    const schoolUuid = activeSchool?.uuid;
    const allowed =
        !!activeSchool &&
        canAccessSchoolSection(activeSchool.permissions, 'vehicles');

    const vehicles = useQuery({
        queryKey: ['school-vehicles', schoolUuid],
        queryFn: () => fetchSchoolVehicles(schoolUuid as string),
        enabled: !!schoolUuid && allowed,
    });
    useAuthErrorSignOut(vehicles.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Pojazdy' }} />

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
                    description="Nie masz uprawnień do listy pojazdów."
                />
            ) : (
                <QueryState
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
            )}
        </Screen>
    );
}
