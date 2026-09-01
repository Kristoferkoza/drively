import { useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { UserCheck, Users } from 'lucide-react-native';

import {
    EmptyState,
    Group,
    Input,
    Label,
    ListTruncationNotice,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    Tabs,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StudentRow } from '@/features/students/StudentRow';
import {
    fetchSchoolStudents,
    type StudentListFilters as Filters,
} from '@/features/students/api';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/** The strip narrows to one status; 'ALL' is the absence of that filter. */
type StatusTab = 'ALL' | NonNullable<Filters['status']>;

// The plural of each badge, from the same source as the badge itself (web
// lib/status/students.ts, through STUDENT_STATUS). The old chips said
// "Zawieszeni" above rows badged "Wstrzymany", which is two names for one state.
const STATUS_LABELS: Record<NonNullable<Filters['status']>, string> = {
    ACTIVE: 'Aktywni',
    SUSPENDED: 'Wstrzymani',
    INACTIVE: 'Zakończeni',
};

// Tabs, not chips: picking one swaps the whole list under it, which is what a
// tab strip says and a row of chips does not. That chip row also set
// `adjustsFontSizeToFit`, so its longest label silently shrinks.
const STATUS_TABS: readonly { value: StatusTab; label: string }[] = [
    { value: 'ALL', label: 'Wszyscy' },
    { value: 'ACTIVE', label: STATUS_LABELS.ACTIVE },
    { value: 'SUSPENDED', label: STATUS_LABELS.SUSPENDED },
    { value: 'INACTIVE', label: STATUS_LABELS.INACTIVE },
];

/**
 * School learner roster. Concrete route overriding the [section] placeholder
 * for the 'kursanci' slug. Deep link guarded on the students section.
 *
 * Ninety learners compared on the same two fields are a table, not a stack of
 * cards (DESIGN.md section 5, "Dane to wiersze, karta jest wyjątkiem"): the
 * header names the school and the one count that is on screen, the strip
 * narrows it, and every learner is a row whose hours line up in a column.
 *
 * Both controls ask the backend rather than filtering the page that happens to
 * be loaded: the list is capped at a hundred rows, so a local filter would
 * search the first hundred and quietly miss the rest.
 */
export default function SchoolStudentsScreen() {
    const access = useSchoolAccess('students:view');
    const manageAccess = useSchoolAccess('students:manage');
    const canManage = manageAccess.allowed;
    const schoolUuid = access.schoolUuid;
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [status, setStatus] = useState<Filters['status']>(undefined);

    // Typing a name sends one request per pause, not per keystroke.
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(timer);
    }, [search]);

    const students = useQuery({
        queryKey: ['school-students', schoolUuid, debouncedSearch, status],
        queryFn: () =>
            fetchSchoolStudents(schoolUuid as string, {
                search: debouncedSearch,
                status,
            }),
        enabled: !!schoolUuid,
        // The loaded page stays on screen while a narrower one arrives, so the
        // list does not blink to a spinner at every pause in typing.
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(students.error);

    const items = students.data?.items ?? [];
    const hasFilters = !!debouncedSearch || !!status;

    // "0" is an answer, and the screen does not have one until the request
    // lands. Keyed on the data rather than on `isLoading`, because a first
    // fetch that failed leaves `isLoading` false with no data, which would put
    // "Kursanci 0" directly above "Nie udało się wczytać kursantów".
    const countValue = students.data ? String(students.data.totalCount) : '…';

    // The backend counted what the filters asked for, so the label says which
    // question the number answers instead of claiming the whole roster.
    const statusLabel = status ? STATUS_LABELS[status] : 'Kursanci';
    const countLabel = debouncedSearch ? 'Wyniki' : statusLabel;

    return (
        <Screen
            edges={['bottom']}
            // SchoolGate's own four answers (loading, error, no school, no
            // permission) bring no gutter, and the roster they guard is full
            // bleed, so the padding is on exactly while the gate is what is on
            // screen.
            //
            // Both halves are needed. `allowed` is computed from the cached
            // membership alone, so it stays true while the refetch behind it is
            // still running or has failed, and the gate is showing its spinner
            // or its retry button: keying on it alone put the failure message
            // flush against the screen edge.
            className={cn(
                (access.status !== 'ready' || !access.allowed) && 'px-5 pt-4',
            )}
        >
            <Stack.Screen options={{ title: 'Kursanci' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do listy kursantów."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Kursanci"
                    stats={[{ label: countLabel, value: countValue }]}
                >
                    {/* The field sits on the plate, right under the number it
                        changes: on a phone the name is the question and the
                        strip below only refines it. */}
                    <Input
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Szukaj: imię, e-mail, telefon"
                        autoCapitalize="none"
                        autoCorrect={false}
                        accessibilityLabel="Szukaj kursanta"
                        returnKeyType="search"
                        onSubmitEditing={() =>
                            setDebouncedSearch(search.trim())
                        }
                    />
                </ScreenHeader>

                {/*
                 * Only for somebody who can act on the queue. Showing the way
                 * in to a screen that answers "nie masz uprawnień" is worse
                 * than not showing it (L26-MOB-C01).
                 *
                 * It stays a sibling of the list and never its
                 * ListHeaderComponent: QueryState returns early while the
                 * roster loads and when it fails, so a header inside the
                 * FlatList would take away the app's only route to the queue
                 * exactly when the roster is the thing that is broken.
                 */}
                {canManage && (
                    <Group>
                        <NavRow
                            icon={UserCheck}
                            label="Kolejka do instruktora"
                            description="Kursanci bez przypisanego instruktora"
                            onPress={() =>
                                router.push('/szkola/kursanci-oczekujacy')
                            }
                            last
                        />
                    </Group>
                )}

                <Label className="px-5 pb-2 pt-4">Status</Label>
                <Tabs
                    options={STATUS_TABS}
                    value={status ?? 'ALL'}
                    onChange={(value) =>
                        setStatus(value === 'ALL' ? undefined : value)
                    }
                />

                {/* QueryState brings no padding of its own, and the rows below
                    it are full bleed (each pays its own px-5), so the gutter
                    goes to those two states. */}
                <View
                    className={cn(
                        'flex-1',
                        (students.isLoading || !!students.error) && 'px-5 pt-4',
                    )}
                >
                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję kursantów"
                        isLoading={students.isLoading}
                        isError={!!students.error}
                        onRetry={students.refetch}
                        errorText="Nie udało się wczytać kursantów."
                    >
                        {/* Fixed above the list rather than a
                            ListHeaderComponent, because a column label that
                            scrolls away leaves a bare "12/30" three rows down
                            with nothing naming it. */}
                        {items.length > 0 && (
                            <View className="flex-row justify-between px-5 pb-2 pt-4">
                                <Label>Kursant</Label>
                                <Label>Jazdy</Label>
                            </View>
                        )}

                        <FlatList
                            className="flex-1"
                            data={items}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item, index }) => (
                                <StudentRow
                                    student={item}
                                    first={index === 0}
                                    // Narrowed to one status, every row would
                                    // carry the same badge, and a mark on every
                                    // row marks nothing.
                                    markStatus={!status}
                                    onPress={() =>
                                        router.push(
                                            `/szkola/kursant/${item.uuid}`,
                                        )
                                    }
                                />
                            )}
                            showsVerticalScrollIndicator={false}
                            // A tap on a learner while the keyboard is up opens
                            // them instead of being spent dismissing it.
                            keyboardShouldPersistTaps="handled"
                            keyboardDismissMode="on-drag"
                            contentContainerStyle={{ paddingBottom: 24 }}
                            onRefresh={students.refetch}
                            refreshing={students.isRefetching}
                            ListFooterComponent={
                                <View className="px-5">
                                    <ListTruncationNotice
                                        shown={items.length}
                                        total={students.data?.totalCount ?? 0}
                                        nouns={{
                                            one: 'kursanta',
                                            few: 'kursantów',
                                            many: 'kursantów',
                                        }}
                                    />
                                </View>
                            }
                            ListEmptyComponent={
                                // An empty roster and an empty result are two
                                // different facts, and only one of them is
                                // fixed by clearing a filter.
                                <EmptyState
                                    icon={Users}
                                    title={
                                        hasFilters
                                            ? 'Brak wyników'
                                            : 'Brak kursantów'
                                    }
                                    description={
                                        hasFilters
                                            ? 'Żaden kursant nie pasuje do wyszukiwania. Zmień frazę albo wybierz „Wszyscy".'
                                            : 'Ta szkoła nie ma jeszcze żadnych kursantów.'
                                    }
                                />
                            }
                        />
                    </QueryState>
                </View>
            </SchoolGate>
        </Screen>
    );
}
