import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import {
    Group,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    VehicleCard,
    isValidityExpired,
} from '@/features/vehicles/VehicleCard';
import { VehicleEditForm } from '@/features/vehicles/VehicleEditForm';
import { fetchSchoolVehicle } from '@/features/vehicles/api';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Vehicle detail. Reuses VehicleCard for the shared summary and adds the fields
// the list omits (full category name, lesson counts, service notes). Guarded on
// the vehicles section like the list. Members with vehicles:manage additionally
// get VehicleEditForm below (QA-MOBILE-020); everyone else keeps the read-only
// view that shipped before.
export default function VehicleDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('vehicles:view');
    // Editing is its own capability, separate from reading the fleet.
    const manage = useSchoolAccess('vehicles:manage');
    const schoolUuid = access.schoolUuid;

    const vehicle = useQuery({
        queryKey: ['school-vehicle', schoolUuid, uuid],
        queryFn: () => fetchSchoolVehicle(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(vehicle.error);

    const today = new Date();

    return (
        <Screen scroll edges={['bottom']} className="pb-6">
            <Stack.Screen options={{ title: 'Pojazd' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do pojazdów."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję dane pojazdu"
                    isLoading={vehicle.isLoading}
                    isError={!!vehicle.error}
                    onRetry={vehicle.refetch}
                    errorText="Nie udało się wczytać pojazdu."
                >
                    {vehicle.data && (
                        <View>
                            <ScreenHeader
                                plate={vehicle.data.licenseCategoryName.charAt(
                                    0,
                                )}
                                eyebrow={
                                    vehicle.data.registrationNumber || undefined
                                }
                                title={`${vehicle.data.brand} ${vehicle.data.model}`}
                                stats={[
                                    {
                                        label: 'Kategoria',
                                        value: vehicle.data.licenseCategoryName,
                                    },
                                    {
                                        label: 'Zaplanowane',
                                        value: String(
                                            vehicle.data.scheduledLessonsCount,
                                        ),
                                    },
                                    {
                                        label: 'Zakończone',
                                        value: String(
                                            vehicle.data.completedLessonsCount,
                                        ),
                                    },
                                ]}
                            />

                            {/* The header already names the vehicle, so
                                repeating the card here would say it twice. What
                                is left is the only thing the header cannot
                                carry: the dates that decide whether the car may
                                be driven at all. */}
                            <Group title="Ważność">
                                <ValidityRow
                                    label="Przegląd"
                                    iso={vehicle.data.inspectionValidUntil}
                                    today={today}
                                />
                                <ValidityRow
                                    label="OC"
                                    iso={vehicle.data.insuranceValidUntil}
                                    today={today}
                                />
                                <ValidityRow
                                    label="AC"
                                    iso={vehicle.data.autocascoValidUntil}
                                    today={today}
                                    last
                                />
                            </Group>

                            {vehicle.data.serviceNotes && (
                                <Group title="Notatki serwisowe">
                                    <View className="px-5 py-3">
                                        <Text className="text-dense text-muted-foreground">
                                            {vehicle.data.serviceNotes}
                                        </Text>
                                    </View>
                                </Group>
                            )}

                            {manage.allowed && schoolUuid && (
                                <View className="px-5 pt-5">
                                    <VehicleEditForm
                                        schoolUuid={schoolUuid}
                                        vehicle={vehicle.data}
                                    />
                                </View>
                            )}
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

/**
 * One expiry date as a row. The phrase carries the state as well as the colour,
 * because colour is never the only signal (DESIGN.md §5).
 */
function ValidityRow({
    label,
    iso,
    today,
    last = false,
}: {
    label: string;
    iso: string | null;
    today: Date;
    last?: boolean;
}) {
    const expired = isValidityExpired(iso, today);
    return (
        <Row
            label={label}
            value={iso ? formatDate(iso) : 'brak'}
            hint={expired ? 'wygasł' : undefined}
            danger={expired}
            last={last}
        />
    );
}
