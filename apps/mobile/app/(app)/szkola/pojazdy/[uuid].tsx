import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { ValidityRow } from '@/components/ValidityRow';
import {
    Badge,
    Card,
    Group,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { VehicleEditForm } from '@/features/vehicles/VehicleEditForm';
import { fetchSchoolVehicle } from '@/features/vehicles/api';
import {
    VEHICLE_TRANSMISSION,
    getVehicleNotice,
} from '@/features/vehicles/status';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/** The answer comes first and only when it is not a plain yes: one card, one marker. */
export default function VehicleDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('vehicles:view');
    // Editing is its own capability, separate from reading the fleet.
    const manage = useSchoolAccess('vehicles:manage');
    const schoolUuid = access.schoolUuid;

    const vehicle = useQuery({
        queryKey: keys.vehicles.detail(schoolUuid, uuid),
        queryFn: () => fetchSchoolVehicle(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(vehicle.error);

    const data = vehicle.data;
    const today = new Date();
    const notice = data ? getVehicleNotice(data, today) : null;

    // `refetch` ignores a query's `enabled`, and this gesture sits on the Screen,
    // which wraps the gate, so it is wired only once there is a school to ask about.
    const refresh = schoolUuid ? () => vehicle.refetch() : undefined;

    return (
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refresh}>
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
                    {data && (
                        <View>
                            <ScreenHeader
                                // The category code, which is what a sign on a roof
                                // carries. Not `licenseCategoryName`: the seed sets
                                // it to the code, and names a tram row in words.
                                plate={data.licenseCategory || undefined}
                                eyebrow={data.registrationNumber || undefined}
                                title={`${data.brand} ${data.model}`}
                                stats={[
                                    {
                                        label: 'Zaplanowane',
                                        value: String(
                                            data.scheduledLessonsCount,
                                        ),
                                    },
                                    {
                                        label: 'Zakończone',
                                        value: String(
                                            data.completedLessonsCount,
                                        ),
                                    },
                                ]}
                            />

                            {notice && (
                                <Card
                                    weight="hero"
                                    marker
                                    className="mx-5 mt-5 gap-2"
                                >
                                    <Badge variant={notice.variant}>
                                        {notice.label}
                                    </Badge>
                                    <Text className="text-dense text-muted-foreground">
                                        {notice.description}
                                    </Text>
                                </Card>
                            )}

                            {/* The plate is hidden from assistive tech, so its category
                                is a labelled row here too, as in szkola/jazda/[uuid];
                                the other two facts appear nowhere else. */}
                            <Group title="Dane pojazdu">
                                <Row
                                    label="Kategoria"
                                    value={data.licenseCategory}
                                />
                                <Row
                                    label="Skrzynia biegów"
                                    value={
                                        VEHICLE_TRANSMISSION[data.transmission]
                                    }
                                />
                                <Row
                                    label="Rocznik"
                                    value={String(data.year)}
                                    last
                                />
                            </Group>

                            {/* The dates the card above answered from,
                                plus the optional cover it does not answer from. */}
                            <Group title="Ważność">
                                <ValidityRow
                                    label="Przegląd"
                                    iso={data.inspectionValidUntil}
                                    today={today}
                                    expiredHint="wygasł"
                                />
                                <ValidityRow
                                    label="OC"
                                    iso={data.insuranceValidUntil}
                                    today={today}
                                    expiredHint="wygasł"
                                />
                                <ValidityRow
                                    label="AC"
                                    iso={data.autocascoValidUntil}
                                    today={today}
                                    expiredHint="wygasł"
                                    last
                                />
                            </Group>

                            {data.serviceNotes && (
                                <Group title="Notatki serwisowe">
                                    <View className="px-5 py-3">
                                        <Text className="text-dense text-muted-foreground">
                                            {data.serviceNotes}
                                        </Text>
                                    </View>
                                </Group>
                            )}

                            {manage.allowed && schoolUuid && (
                                <View className="px-5 pt-5">
                                    <VehicleEditForm
                                        schoolUuid={schoolUuid}
                                        vehicle={data}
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
