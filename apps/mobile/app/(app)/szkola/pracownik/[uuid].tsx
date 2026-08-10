import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import {
    Badge,
    Card,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StaffAccessPanel } from '@/features/staff/StaffAccessPanel';
import { fetchStaffMember } from '@/features/staff/api';
import { isValidityExpired } from '@/features/vehicles/VehicleCard';
import { formatDate } from '@/lib/date';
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
        <Screen scroll edges={['bottom']} className="gap-6 p-6">
            <Stack.Screen
                options={{
                    headerShown: true,
                    title: fullName || 'Pracownik',
                }}
            />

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
                    {data ? (
                        <View className="gap-6">
                            <Card className="gap-2">
                                <View className="flex-row items-start gap-2">
                                    <Text weight="bold" className="flex-1">
                                        {fullName || data.email}
                                    </Text>
                                    <Badge
                                        variant={
                                            data.status === 'ACTIVE'
                                                ? 'success'
                                                : 'secondary'
                                        }
                                    >
                                        {data.status === 'ACTIVE'
                                            ? 'Aktywny'
                                            : 'Nieaktywny'}
                                    </Badge>
                                </View>
                                {data.position ? (
                                    <Text className="text-sm text-muted-foreground">
                                        {data.position}
                                    </Text>
                                ) : null}
                                <Text className="text-sm">{data.email}</Text>
                                {data.phoneNumber ? (
                                    <Text className="text-sm">
                                        {data.phoneNumber}
                                    </Text>
                                ) : null}
                                <Text className="text-xs text-muted-foreground">
                                    {`W szkole od ${formatDate(data.joinDate)}`}
                                </Text>
                            </Card>

                            <View className="gap-3">
                                <Heading className="text-lg">
                                    Uprawnienia do nauki jazdy
                                </Heading>
                                <Card className="gap-1">
                                    <Text className="text-sm text-muted-foreground">
                                        {data.categories.length > 0
                                            ? `Kategorie: ${data.categories.join(', ')}`
                                            : 'Bez przypisanych kategorii'}
                                    </Text>
                                    <ValidityLine
                                        label="Badanie lekarskie"
                                        iso={data.medicalExamValidUntil}
                                        today={today}
                                    />
                                    <ValidityLine
                                        label="Badanie psychologiczne"
                                        iso={data.psychologicalExamValidUntil}
                                        today={today}
                                    />
                                    <ValidityLine
                                        label="Legitymacja instruktora"
                                        iso={data.instructorLicenceValidUntil}
                                        today={today}
                                    />
                                </Card>
                            </View>

                            <View className="gap-3">
                                <Heading className="text-lg">Oddziały</Heading>
                                <Card>
                                    <Text className="text-sm text-muted-foreground">
                                        {data.allBranches
                                            ? 'Pracuje we wszystkich oddziałach szkoły.'
                                            : `Przypisane oddziały: ${data.branchUuids.length}`}
                                    </Text>
                                </Card>
                            </View>

                            <StaffAccessPanel
                                member={data}
                                canManage={manage.allowed}
                                isSelf={me.data?.uuid === data.uuid}
                            />
                        </View>
                    ) : null}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

/**
 * One expiry date. "po terminie" rather than "wygasł" on purpose: the three
 * documents differ in grammatical gender, and one neutral phrase beats three
 * inflected copies of the same sentence.
 */
function ValidityLine({
    label,
    iso,
    today,
}: {
    label: string;
    iso: string | null;
    today: Date;
}) {
    const expired = isValidityExpired(iso, today);
    return (
        <Text
            className={`text-xs ${expired ? 'text-destructive' : 'text-muted-foreground'}`}
        >
            {`${label}: ${iso ? formatDate(iso) : '—'}`}
            {expired ? ' (po terminie)' : ''}
        </Text>
    );
}
