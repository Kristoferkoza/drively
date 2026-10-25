import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Car } from 'lucide-react-native';

import {
    EmptyState,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
    rowPosition,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { vehiclesEmptyDescription } from '@/features/memberships/emptyStates';
import { VehicleRow } from '@/features/vehicles/VehicleRow';
import { fetchSchoolVehicles } from '@/features/vehicles/api';
import { cn } from '@/lib/cn';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';

/** Adding a car stays computer-only, named at the end rather than a silently missing button. */
export default function SchoolVehiclesScreen() {
    const access = useSchoolAccess('vehicles:view');
    const manage = useSchoolAccess('vehicles:manage');
    const schoolUuid = access.schoolUuid;

    const vehicles = useQuery({
        queryKey: keys.vehicles.list(schoolUuid),
        queryFn: () => fetchSchoolVehicles(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(vehicles.error);

    const items = vehicles.data ?? [];
    const available = items.filter(
        (vehicle) => vehicle.status === 'ACTIVE',
    ).length;

    return (
        <Screen
            edges={['bottom']}
            className={cn(
                (access.status !== 'ready' || !access.allowed) && 'px-5 pt-4',
            )}
        >
            <Stack.Screen options={{ title: 'Pojazdy' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy pojazdów."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Pojazdy"
                    stats={
                        vehicles.data
                            ? [
                                  {
                                      label: 'Wszystkie',
                                      value: String(items.length),
                                  },
                                  {
                                      label: 'Dostępne',
                                      value: String(available),
                                  },
                              ]
                            : []
                    }
                />

                <View
                    className={cn(
                        'flex-1',
                        (vehicles.isLoading || !!vehicles.error) && 'px-5 pt-4',
                    )}
                >
                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję pojazdy"
                        isLoading={vehicles.isLoading}
                        isError={!!vehicles.error}
                        onRetry={vehicles.refetch}
                        errorText="Nie udało się wczytać pojazdów."
                    >
                        {/* Virtualized: the endpoint returns every vehicle,
                            so a multi-branch fleet would mount at once. */}
                        <FlatList
                            className="flex-1"
                            data={items}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item, index }) => (
                                <VehicleRow
                                    vehicle={item}
                                    first={index === 0}
                                    last={rowPosition(index, items).last}
                                    onPress={() =>
                                        router.push(
                                            schoolRoutes.vehicle.format({
                                                uuid: item.uuid,
                                            }),
                                        )
                                    }
                                />
                            )}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 24 }}
                            onRefresh={vehicles.refetch}
                            refreshing={vehicles.isRefetching}
                            ListFooterComponent={
                                manage.allowed && items.length > 0 ? (
                                    <Text className="px-5 pt-4 text-caption text-muted-foreground">
                                        Nowy pojazd dodasz w panelu na
                                        komputerze. Status, terminy ważności i
                                        notatki serwisowe istniejącego pojazdu
                                        poprawisz też z telefonu, w jego
                                        szczegółach.
                                    </Text>
                                ) : null
                            }
                            ListEmptyComponent={
                                <View className="px-5 pt-6">
                                    <EmptyState
                                        icon={Car}
                                        title="Brak pojazdów"
                                        description={vehiclesEmptyDescription(
                                            manage.allowed,
                                        )}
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
