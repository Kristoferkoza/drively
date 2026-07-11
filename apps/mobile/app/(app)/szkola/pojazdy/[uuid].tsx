import { ActivityIndicator, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ShieldOff } from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { VehicleCard } from '@/features/vehicles/VehicleCard';
import { fetchSchoolVehicle } from '@/features/vehicles/api';
import { canAccessSchoolSection } from '@/lib/permissions/sections';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Vehicle detail. Reuses VehicleCard for the shared summary and adds the fields
// the list omits (full category name, lesson counts, service notes). Guarded on
// the vehicles section like the list.
export default function VehicleDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const { status, activeSchool, refetch } = useActiveSchool();
    const schoolUuid = activeSchool?.uuid;
    const allowed =
        !!activeSchool &&
        canAccessSchoolSection(activeSchool.permissions, 'vehicles');

    const vehicle = useQuery({
        queryKey: ['school-vehicle', schoolUuid, uuid],
        queryFn: () => fetchSchoolVehicle(schoolUuid as string, uuid),
        enabled: !!schoolUuid && allowed && !!uuid,
    });
    useAuthErrorSignOut(vehicle.error);

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Pojazd' }} />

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
                    description="Nie masz uprawnień do pojazdów."
                />
            ) : (
                <QueryState
                    isLoading={vehicle.isLoading}
                    isError={!!vehicle.error}
                    onRetry={vehicle.refetch}
                    errorText="Nie udało się wczytać pojazdu."
                >
                    {vehicle.data ? (
                        <View className="gap-4">
                            <VehicleCard vehicle={vehicle.data} />

                            <Card className="gap-2">
                                <Text weight="bold">Szczegóły</Text>
                                <DetailRow
                                    label="Kategoria"
                                    value={vehicle.data.licenseCategoryName}
                                />
                                <DetailRow
                                    label="Zaplanowane jazdy"
                                    value={String(
                                        vehicle.data.scheduledLessonsCount,
                                    )}
                                />
                                <DetailRow
                                    label="Zakończone jazdy"
                                    value={String(
                                        vehicle.data.completedLessonsCount,
                                    )}
                                />
                            </Card>

                            {vehicle.data.serviceNotes ? (
                                <Card className="gap-1">
                                    <Text weight="bold">Notatki serwisowe</Text>
                                    <Text className="text-sm text-muted-foreground">
                                        {vehicle.data.serviceNotes}
                                    </Text>
                                </Card>
                            ) : null}
                        </View>
                    ) : null}
                </QueryState>
            )}
        </Screen>
    );
}

function DetailRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row justify-between gap-3">
            <Text className="text-sm text-muted-foreground">{label}</Text>
            <Text className="text-sm">{value}</Text>
        </View>
    );
}
