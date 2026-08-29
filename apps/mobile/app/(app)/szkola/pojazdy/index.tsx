import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Car } from 'lucide-react-native';

import { Card, EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { VehicleCard } from '@/features/vehicles/VehicleCard';
import { fetchSchoolVehicles } from '@/features/vehicles/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School vehicle fleet. Concrete route overriding the [section] placeholder for
// the 'pojazdy' slug. Deep link guarded on the vehicles section. Tapping a
// vehicle opens its detail, which carries the edit form for vehicles:manage
// members (QA-MOBILE-020). Filters are a later PR; adding a new vehicle stays
// computer-only, named below instead of a silent missing button.
export default function SchoolVehiclesScreen() {
    const access = useSchoolAccess('vehicles:view');
    const manage = useSchoolAccess('vehicles:manage');
    const schoolUuid = access.schoolUuid;

    const vehicles = useQuery({
        queryKey: ['school-vehicles', schoolUuid],
        queryFn: () => fetchSchoolVehicles(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(vehicles.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ title: 'Pojazdy' }} />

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
                        ListHeaderComponent={
                            manage.allowed ? (
                                <Card className="mb-3 gap-1">
                                    <Text className="text-dense text-muted-foreground">
                                        Nowy pojazd dodasz w panelu na
                                        komputerze. Status, terminy ważności i
                                        notatki serwisowe istniejącego pojazdu
                                        poprawisz też z telefonu, w jego
                                        szczegółach.
                                    </Text>
                                </Card>
                            ) : undefined
                        }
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
