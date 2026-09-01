import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { UserCog } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    ScreenHeader,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StaffRow } from '@/features/staff/StaffRow';
import { fetchSchoolStaff } from '@/features/staff/api';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The school's roster. Concrete route overriding the [section] placeholder for
 * the 'kadra' slug; the deep link is guarded on the staff section, because
 * hiding a tab is not authorization.
 *
 * The counts that used to be a muted card above the list are header stats: how
 * many people work here, how many are still active, and how many are waiting to
 * be let in. That last one has no screen of its own, so it is a fact rather than
 * a row pretending to be a door.
 */
export default function SchoolStaffScreen() {
    const access = useSchoolAccess('staff:view');
    const schoolUuid = access.schoolUuid;

    const staff = useQuery({
        queryKey: ['school-staff', schoolUuid],
        queryFn: () => fetchSchoolStaff(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(staff.error);

    const items = staff.data?.items ?? [];
    const pendingCount = staff.data?.pendingRequestsCount ?? 0;
    // Counted over the rows that arrived, so it may only be stated when the
    // page holds the whole roster: past the 100-row limit "AKTYWNI 100" beside
    // "OSOBY 130" reads as thirty inactive people rather than as a page size.
    const activeCount = items.filter(
        (member) => member.status === 'ACTIVE',
    ).length;
    const wholeRosterLoaded = items.length === staff.data?.totalCount;

    return (
        <Screen
            edges={['bottom']}
            className={cn(
                (access.status !== 'ready' || !access.allowed) && 'px-5 pt-4',
            )}
        >
            <Stack.Screen options={{ title: 'Kadra' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy kadry."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Kadra"
                    stats={
                        staff.data
                            ? [
                                  {
                                      label: 'Osoby',
                                      value: String(staff.data.totalCount),
                                  },
                                  ...(wholeRosterLoaded
                                      ? [
                                            {
                                                label: 'Aktywni',
                                                value: String(activeCount),
                                            },
                                        ]
                                      : []),
                                  // Only when somebody is actually waiting.
                                  ...(pendingCount > 0
                                      ? [
                                            {
                                                label: 'Prośby',
                                                value: String(pendingCount),
                                            },
                                        ]
                                      : []),
                              ]
                            : []
                    }
                />

                <View
                    className={cn(
                        'flex-1',
                        (staff.isLoading || !!staff.error) && 'px-5 pt-4',
                    )}
                >
                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję zespół szkoły"
                        isLoading={staff.isLoading}
                        isError={!!staff.error}
                        onRetry={staff.refetch}
                        errorText="Nie udało się wczytać kadry."
                    >
                        <FlatList
                            className="flex-1"
                            data={items}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item, index }) => (
                                <StaffRow
                                    member={item}
                                    first={index === 0}
                                    last={index === items.length - 1}
                                    onPress={() =>
                                        router.push(
                                            `/szkola/pracownik/${item.uuid}`,
                                        )
                                    }
                                />
                            )}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 24 }}
                            onRefresh={staff.refetch}
                            refreshing={staff.isRefetching}
                            ListFooterComponent={
                                <View className="px-5">
                                    <ListTruncationNotice
                                        shown={items.length}
                                        total={staff.data?.totalCount ?? 0}
                                        nouns={{
                                            one: 'osoby',
                                            few: 'osób',
                                            many: 'osób',
                                        }}
                                    />
                                </View>
                            }
                            ListEmptyComponent={
                                <View className="px-5 pt-6">
                                    <EmptyState
                                        icon={UserCog}
                                        title="Brak pracowników"
                                        description="Ta szkoła nie ma jeszcze żadnych pracowników."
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
