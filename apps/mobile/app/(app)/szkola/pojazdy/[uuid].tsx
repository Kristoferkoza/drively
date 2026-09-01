import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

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
import { isValidityExpired } from '@/features/vehicles/validity';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * One car of the school's fleet.
 *
 * The question that opens this screen is whether the car can be driven today,
 * so the answer comes first, and only when it is not a plain yes: one card,
 * carrying the screen's single marker. Everything below it is rows, because the
 * card that used to hold the dates repeated the make, the plate and the
 * category the header had just given.
 *
 * Guarded on the vehicles section like the list. Members with vehicles:manage
 * additionally get VehicleEditForm below (QA-MOBILE-020); everyone else keeps
 * the read-only view that shipped before.
 */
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

    const data = vehicle.data;
    const today = new Date();
    const notice = data ? getVehicleNotice(data, today) : null;

    // `refetch` ignores a query's `enabled`, and this gesture sits on the
    // Screen, which wraps SchoolGate rather than living inside it. Wired only
    // once there is a school to ask about: on the gate's refusal a pull would
    // otherwise call the endpoint with "undefined" in the path.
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
                                // The category code, which is what a sign on a
                                // roof carries. Not `licenseCategoryName`: the
                                // serializer maps that one to
                                // `license_category.name`, and the licensing
                                // seed sets `name` to the code itself for every
                                // driving category, so it is the same string
                                // with one extra way to go wrong (the
                                // non-driving "TRAM" row is named "Tramwaj", a
                                // word on a plate meant for a category).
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

                            {/* The plate is decoration and the primitive hides
                                it from assistive tech, so the category it shows
                                is a labelled row here as well, the same
                                arrangement szkola/jazda/[uuid] uses. The other
                                two facts appear nowhere else on this screen. */}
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

                            {/* The card above answers whether the car may be
                                driven; these are the dates it answered from,
                                plus the optional cover it deliberately does not
                                answer from. */}
                            <Group title="Ważność">
                                <ValidityRow
                                    label="Przegląd"
                                    iso={data.inspectionValidUntil}
                                    today={today}
                                />
                                <ValidityRow
                                    label="OC"
                                    iso={data.insuranceValidUntil}
                                    today={today}
                                />
                                <ValidityRow
                                    label="AC"
                                    iso={data.autocascoValidUntil}
                                    today={today}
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
