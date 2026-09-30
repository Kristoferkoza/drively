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
    rowPosition,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { staffEmptyDescription } from '@/features/memberships/emptyStates';
import { StaffRow } from '@/features/staff/StaffRow';
import { fetchSchoolStaff } from '@/features/staff/api';
import { cn } from '@/lib/cn';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';

/** The waiting count has no screen, so it is a fact rather than a row pretending to be a door. */
export default function SchoolStaffScreen() {
    const access = useSchoolAccess('staff:view');
    const manage = useSchoolAccess('staff:manage');
    const schoolUuid = access.schoolUuid;

    const staff = useQuery({
        queryKey: keys.staff.list(schoolUuid),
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
        (member) => member.membershipStatus === 'active',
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
                                    last={rowPosition(index, items).last}
                                    onPress={() =>
                                        router.push(
                                            schoolRoutes.staffMember.format({
                                                uuid: item.uuid,
                                            }),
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
                                        description={staffEmptyDescription(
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
