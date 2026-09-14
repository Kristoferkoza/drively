import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { Group, QueryState, Row, Screen, ScreenHeader } from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StaffAccessPanel } from '@/features/staff/StaffAccessPanel';
import { fetchStaffMember } from '@/features/staff/api';
import { isValidityExpired } from '@/features/vehicles/validity';
import { formatDate } from '@/lib/date';
import { DATA_SCOPE_LABELS } from '@/lib/permissions/workPermissions';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Their students, lessons and availability arrive in the same payload and are
// deliberately not shown: each already has its own screen, and a profile that
// repeats them is a second place to keep in sync.
export default function StaffMemberScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('staff:view');
    // Granting a role is its own key, separate from reading the roster.
    const manage = useSchoolAccess('action:manage_staff_permissions');
    const schoolUuid = access.schoolUuid;

    const member = useQuery({
        queryKey: keys.staff.member(schoolUuid, uuid),
        queryFn: () => fetchStaffMember(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(member.error);

    // Only to keep the screen from offering an action the backend refuses; the
    // refusal itself stays server-side. Reuses the profile's cached query, so it
    // costs nothing on a phone that has been to the profile tab.
    const me = useQuery({ queryKey: keys.me.all, queryFn: fetchMe });

    const data = member.data;
    const fullName = data
        ? [data.firstName, data.lastName].filter(Boolean).join(' ')
        : '';
    const today = new Date();

    return (
        <Screen
            scroll
            edges={['bottom']}
            className="pb-6"
            onRefresh={member.refetch}
        >
            <Stack.Screen options={{ title: fullName || 'Pracownik' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do danych kadry."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję dane pracownika"
                    isLoading={member.isLoading}
                    isError={!!member.error}
                    onRetry={member.refetch}
                    errorText="Nie udało się wczytać pracownika."
                >
                    {data && (
                        <View>
                            <ScreenHeader
                                eyebrow={`Kadra · ${DATA_SCOPE_LABELS[data.dataScope]}`}
                                title={fullName || data.email}
                                stats={[
                                    {
                                        label: 'Status',
                                        value:
                                            data.status === 'ACTIVE'
                                                ? 'Aktywny'
                                                : 'Nieaktywny',
                                    },
                                    {
                                        label: 'Kategorie',
                                        value:
                                            data.categories.length > 0
                                                ? data.categories.join(' ')
                                                : 'brak',
                                    },
                                    {
                                        label: 'W szkole od',
                                        value: formatDate(data.joinDate),
                                    },
                                ]}
                            />

                            <Group title="Uprawnienia do nauki jazdy">
                                <ValidityRow
                                    label="Badanie lekarskie"
                                    iso={data.medicalExamValidUntil}
                                    today={today}
                                />
                                <ValidityRow
                                    label="Badanie psychologiczne"
                                    iso={data.psychologicalExamValidUntil}
                                    today={today}
                                />
                                <ValidityRow
                                    label="Legitymacja instruktora"
                                    iso={data.instructorLicenceValidUntil}
                                    today={today}
                                    last
                                />
                            </Group>

                            <Group title="Kontakt">
                                <Row label="E-mail" value={data.email} />
                                <Row
                                    label="Telefon"
                                    value={data.phoneNumber || 'brak'}
                                    last
                                />
                            </Group>

                            <Group title="Oddziały">
                                <Row
                                    label="Zakres"
                                    value={
                                        data.dataScope === 'branches'
                                            ? `${data.branchUuids.length} ${plural(
                                                  data.branchUuids.length,
                                                  'oddział',
                                                  'oddziały',
                                                  'oddziałów',
                                              )}`
                                            : 'bez ograniczeń'
                                    }
                                    last
                                />
                            </Group>

                            <View className="px-5 pt-5">
                                <StaffAccessPanel
                                    member={data}
                                    canManage={manage.allowed}
                                    isSelf={me.data?.uuid === data.uuid}
                                />
                            </View>
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

/** One neutral phrase beats three inflected copies; a separate hint, so it survives without colour. */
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
            hint={expired ? 'po terminie' : undefined}
            danger={expired}
            last={last}
        />
    );
}
