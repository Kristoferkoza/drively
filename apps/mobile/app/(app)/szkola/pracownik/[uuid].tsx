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
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * One staff member, as a school owner or the front desk reads them on a phone.
 *
 * Three things in order of how often they are the reason for opening this: who
 * this is and how to reach them, whether their papers still let them teach
 * (L26-KAD-01), and what they can do in the school.
 *
 * Their students, lessons and availability arrive in the same payload and are
 * deliberately not shown - each already has its own screen, and a profile that
 * repeats them is a second place to keep in sync.
 *
 * Presentation follows the mobile grammar: the person goes on the "Tablica"
 * header together with the facts that decide whether they may work at all, and
 * everything else is row groups. The previous version made every section a card
 * of equal weight, which fit four facts on a 2400px screen and gave the person's
 * name no more prominence than a one-sentence note about branches.
 */
export default function StaffMemberScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('staff:view');
    // Granting a role is its own key, separate from reading the roster.
    const manage = useSchoolAccess('action:manage_staff_permissions');
    const schoolUuid = access.schoolUuid;

    const member = useQuery({
        queryKey: ['staff-member', uuid, schoolUuid],
        queryFn: () => fetchStaffMember(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(member.error);

    // Only to keep the screen from offering an action the backend refuses; the
    // refusal itself stays server-side. Reuses the profile's cached query, so it
    // costs nothing on a phone that has been to the profile tab.
    const me = useQuery({ queryKey: ['me'], queryFn: fetchMe });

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

/**
 * One expiry date as a row. "po terminie" rather than "wygasł" on purpose: the
 * three documents differ in grammatical gender, and one neutral phrase beats
 * three inflected copies of the same sentence.
 *
 * The phrase is a separate hint rather than a suffix inside the value, so the
 * state survives being read without colour (DESIGN.md §5).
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
            hint={expired ? 'po terminie' : undefined}
            danger={expired}
            last={last}
        />
    );
}
