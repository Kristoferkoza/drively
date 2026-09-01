import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    CheckCircle2,
    ChevronRight,
    ClipboardList,
    MessageSquare,
} from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Group,
    Label,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Tabs,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    cancelInstructorProposal,
    fetchOperationsInbox,
    type InboxItem,
} from '@/features/operations/api';
import {
    QUEUES,
    buildBucketFilterOptions,
    describeHiddenBucketsNotice,
    describeParties,
    filterByQueue,
    getItemHref,
    getQuickAction,
    groupByBucket,
} from '@/features/operations/buckets';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * What the school still owes somebody, worst first.
 *
 * The buckets and the urgency are the backend's answer, not a sort applied
 * here: an overdue item and a "later" one are two different amounts of trouble,
 * and ordering by date alone would bury the first under the second.
 *
 * Rows lead to the screen that resolves them where this build has one. A row
 * that goes nowhere beats a row that goes to a blank screen, so the rest stay
 * unlinked rather than guessing a route.
 *
 * The screen asks two questions and it used to ask both in the same shape: two
 * stacked rows of chips, each a single-choice question dressed as a row of
 * independent buttons, truncating mid-word at the screen edge. They now have
 * the two shapes the grammar reserves for them. The time bucket is the wider
 * question (five long names, each carrying the school's real count) and picking
 * one refetches, so it is section navigation: `Tabs`, which scrolls and fades
 * instead of cutting a word in half. The kind of work is one choice out of a
 * few, so it is a `SegmentedControl`, one bordered container that looks like
 * one question, and it offers only the kinds actually present, because a
 * segment leading to an empty list is a segment that wasted a tap.
 *
 * Picking a bucket is the screen's primary interaction and it refetches under
 * a new query key, so the previous answer stays on screen while the next one
 * is in flight. Otherwise the headline, the counts on the tabs and the kind
 * control would all unmount and come back on every tap, when the one thing
 * genuinely waiting for that fetch is the list.
 */

// The tab that means "no bucket filter". Backend bucket keys are upper-case
// enum values, so a lower-case sentinel cannot collide with one.
const ALL_BUCKETS = 'all';

export default function SchoolInboxScreen() {
    const access = useSchoolAccess('students:view');
    // The task list is gated on managing students, not viewing them: it is what
    // the front desk works from and its rows name learners.
    const canManageStudents = useSchoolAccess('students:manage').allowed;
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [queue, setQueue] = useState('all');
    // `null` = every time bucket, which is what the "Wszystko" tab selects.
    // Selecting one sends `bucket` to the backend (QA-MOBILE-018): the school's
    // buckets are sorted worst-first, so a single unfiltered page can be
    // entirely "Przeterminowane" and never reach "Dziś"/"W tym tygodniu" at all.
    const [bucket, setBucket] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const inbox = useQuery({
        queryKey: ['operations-inbox', schoolUuid, bucket],
        queryFn: () =>
            fetchOperationsInbox(schoolUuid as string, bucket ?? undefined),
        enabled: !!schoolUuid,
        // Picking a bucket changes the key, so without this `inbox.data` is
        // undefined for the whole refetch and the headline, its "Pilne" number,
        // the counts on the tabs and the kind control all unmount and come
        // back on the screen's primary interaction. Keeping the previous
        // answer costs nothing in accuracy: the backend computes `counts` from
        // the school's whole unfiltered set before any bucket narrows anything
        // (`build_school_operations_inbox`), so the numbers in flight are the
        // numbers already on screen. Same option and same reason as the two
        // queues this screen links to (szkola/zadania.tsx, szkola/zapytania.tsx).
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(inbox.error);

    const cancelProposal = useMutation({
        mutationFn: (item: InboxItem) =>
            cancelInstructorProposal(
                schoolUuid as string,
                item.enrollmentUuid as string,
                item.subjectUuid,
            ),
        onSuccess: () => {
            setError(null);
            void queryClient.invalidateQueries({
                queryKey: ['operations-inbox'],
            });
        },
        onError: () =>
            setError('Nie udało się wycofać propozycji. Spróbuj ponownie.'),
    });

    const items = inbox.data?.items ?? [];
    const counts = inbox.data?.counts;
    const groups = inbox.data ? groupByBucket(filterByQueue(items, queue)) : [];
    const bucketOptions = buildBucketFilterOptions(counts?.byBucket ?? []);
    const queueOptions = buildQueueOptions(items, queue);
    const isFiltered = queue !== 'all' || bucket !== null;
    // Only meaningful for "every bucket": once one bucket is picked, its own
    // real count from `bucketOptions` already fits inside the page limit.
    const hiddenBucketsNotice =
        bucket === null && inbox.data
            ? describeHiddenBucketsNotice(items.length, inbox.data.totalCount)
            : null;

    // `byBucket` is computed from the school's whole, unfiltered set, so this
    // total names the queue rather than the page: it does not shrink when a
    // bucket is picked. Summing it is exact, because the one bucket
    // `buildBucketFilterOptions` leaves out is the one no provider ever assigns.
    const openCount = bucketOptions.reduce(
        (sum, option) => sum + option.count,
        0,
    );

    // `refetch` ignores a query's `enabled`, and this gesture sits on the
    // Screen, which wraps SchoolGate rather than living inside it. Wired only
    // once there is a school to ask about: on the gate's refusal a pull would
    // otherwise call the endpoint with "undefined" in the path.
    const refresh = schoolUuid ? () => inbox.refetch() : undefined;

    return (
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refresh}>
            <Stack.Screen options={{ title: 'Do zrobienia' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do skrzynki operacyjnej szkoły."
            >
                {/*
                 * No plate: the object of this screen is a queue, and a queue
                 * has no letter that stands for anything. Its size is the
                 * headline instead, and "Pilne" beside it is the one number no
                 * bucket carries, because urgency cuts across all of them.
                 */}
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title={describeQueueSize(counts ? openCount : null)}
                    stats={
                        counts
                            ? [{ label: 'Pilne', value: String(counts.urgent) }]
                            : []
                    }
                />

                {/*
                 * The inbox lists what the system noticed; office tasks are
                 * what somebody wrote down. Neither generates the other, so
                 * the second needs its own way in (L26-MOB-C02).
                 */}
                {canManageStudents && (
                    <Group title="Inne kolejki">
                        <NavRow
                            icon={ClipboardList}
                            label="Zadania biura"
                            description="Lista spisana ręcznie, poza kubełkami"
                            onPress={() => router.push('/szkola/zadania')}
                        />
                        {/*
                         * The only queue about somebody the school does not
                         * have yet, which is why waiting costs a customer
                         * rather than a complaint (L26-MOB-C02).
                         */}
                        <NavRow
                            icon={MessageSquare}
                            label="Zapytania"
                            description="Osoby, które pytały o kurs"
                            onPress={() => router.push('/szkola/zapytania')}
                            last
                        />
                    </Group>
                )}

                {/*
                 * The buckets are sorted worst-first: a school with more
                 * overdue items than fit on one page never reaches "Dziś" at
                 * all under "Wszystko" (QA-MOBILE-018). These counts come from
                 * the unfiltered backend totals, not from the page that
                 * arrived, and picking one narrows the fetch to just it.
                 */}
                <Tabs
                    className="mt-5"
                    options={[
                        { value: ALL_BUCKETS, label: 'Wszystko' },
                        ...bucketOptions.map((option) => ({
                            value: option.key,
                            // The count waits for the school's real totals: a
                            // zero drawn before any answer arrived would read
                            // as an empty bucket.
                            label: counts
                                ? `${option.label} · ${option.count}`
                                : option.label,
                        })),
                    ]}
                    value={bucket ?? ALL_BUCKETS}
                    onChange={(next) =>
                        setBucket(next === ALL_BUCKETS ? null : next)
                    }
                />

                {/* One option left means one answer, and a control with a
                    single segment asks nothing. */}
                {queueOptions.length > 1 && (
                    <View className="gap-2 px-5 pt-4">
                        <Label>Rodzaj sprawy</Label>
                        <SegmentedControl
                            options={queueOptions}
                            value={queue}
                            onChange={setQueue}
                        />
                    </View>
                )}

                {hiddenBucketsNotice && (
                    <Text className="px-5 pt-4 text-caption text-muted-foreground">
                        {hiddenBucketsNotice}
                    </Text>
                )}

                {error && (
                    <Text
                        className="px-5 pt-4 text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                )}

                <View className="pt-2">
                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję skrzynkę spraw"
                        isLoading={inbox.isLoading}
                        isError={!!inbox.error}
                        onRetry={inbox.refetch}
                        errorText="Nie udało się wczytać skrzynki."
                    >
                        {groups.length === 0 ? (
                            <View className="px-5">
                                <EmptyState
                                    icon={CheckCircle2}
                                    title={
                                        isFiltered
                                            ? 'Brak spraw dla wybranego filtra'
                                            : 'Nic nie czeka'
                                    }
                                    description={
                                        isFiltered
                                            ? 'Zmień termin lub rodzaj sprawy, aby zobaczyć pozostałe.'
                                            : 'Szkoła nie ma otwartych spraw operacyjnych. Nowe pojawią się tu same.'
                                    }
                                />
                            </View>
                        ) : (
                            groups.map((group) => (
                                <View key={group.key}>
                                    {/* The number is the rows visible right
                                        here, after the kind filter. The tab
                                        above carries the bucket's backend
                                        total, which no filter narrows, so the
                                        two are different facts: without this
                                        one, three rows sit under a tab that
                                        says forty and nothing states the
                                        three. */}
                                    <Label
                                        className="px-5 pb-2 pt-4"
                                        style={{
                                            fontVariant: ['tabular-nums'],
                                        }}
                                    >
                                        {`${group.label} (${group.items.length})`}
                                    </Label>
                                    <View className="border-t border-border">
                                        {group.items.map((item) => (
                                            <InboxRow
                                                key={item.id}
                                                item={item}
                                                busy={cancelProposal.isPending}
                                                onCancelProposal={() =>
                                                    confirmCancelProposal(
                                                        item,
                                                        () =>
                                                            cancelProposal.mutate(
                                                                item,
                                                            ),
                                                    )
                                                }
                                            />
                                        ))}
                                    </View>
                                </View>
                            ))
                        )}
                    </QueryState>
                </View>
            </SchoolGate>
        </Screen>
    );
}

/** The headline: how much the school owes, before anybody filters anything. */
function describeQueueSize(openCount: number | null): string {
    if (openCount === null) return 'Kolejka szkoły';
    // Not "Nic nie czeka": the empty state a few hundred pixels below says
    // exactly that, and one screen saying the same sentence twice reads as a
    // rendering fault rather than as good news repeated.
    if (openCount === 0) return 'Kolejka jest pusta';

    const noun = plural(openCount, 'sprawa', 'sprawy', 'spraw');
    return `${openCount} ${noun} w kolejce`;
}

/**
 * The kinds of work this set actually contains, as segments.
 *
 * A segment leading to an empty list is a wasted tap, and there are six of them
 * to read past. "Wszystko" and whatever is currently selected survive
 * regardless: dropping the selected kind the moment somebody picks a bucket
 * without it would leave the control holding no value at all, and an empty list
 * with its explanation is the honest answer to that combination.
 */
function buildQueueOptions(
    items: readonly InboxItem[],
    selected: string,
): { value: string; label: string }[] {
    return QUEUES.filter(
        (option) =>
            option.key === 'all' ||
            option.key === selected ||
            filterByQueue(items, option.key).length > 0,
    ).map((option) => ({ value: option.key, label: option.label }));
}

function confirmCancelProposal(item: InboxItem, onConfirm: () => void) {
    Alert.alert(
        'Wycofać propozycję?',
        `Propozycja dla ${
            item.student?.name || 'kursanta'
        } przestanie obowiązywać. Możesz zaproponować instruktora ponownie.`,
        [
            { text: 'Wróć', style: 'cancel' },
            { text: 'Wycofuję', style: 'destructive', onPress: onConfirm },
        ],
    );
}

/**
 * One thing the school owes, as a row rather than a card.
 *
 * Every item used to be a card of identical weight, so a queue whose whole
 * point is that the top of it expires first looked like a stack of equals. The
 * urgent ones now carry a stripe on the leading edge and say "Pilne" in the
 * same breath as their deadline, because a colour on its own is not a status
 * (DESIGN.md §5). The stripe's column is reserved on every row, so the titles
 * still line up under each other.
 */
function InboxRow({
    item,
    busy,
    onCancelProposal,
}: {
    item: InboxItem;
    busy: boolean;
    onCancelProposal: () => void;
}) {
    const colors = useThemeColors();
    const href = getItemHref(item);
    const parties = describeParties(item);
    const quickAction = getQuickAction(item);
    const meta = [
        item.dueAt ? `Termin: ${formatDateTime(item.dueAt)}` : null,
        item.urgent ? 'Pilne' : null,
    ]
        .filter(Boolean)
        .join(' · ');
    // Said once, in full. The row used to hand its title to the pressable as a
    // label and then render the same string as a child, so a screen reader
    // announced the name twice and the deadline not at all.
    const spoken = [item.title, parties, meta].filter(Boolean).join('. ');

    const content = (
        <>
            <View
                aria-hidden
                className="w-1 self-stretch rounded-sm"
                style={{
                    backgroundColor: item.urgent
                        ? colors.destructive
                        : 'transparent',
                }}
            />
            <View className="flex-1 gap-0.5">
                <Text weight="bold" className="text-dense">
                    {item.title}
                </Text>
                {parties && (
                    <Text className="text-caption text-muted-foreground">
                        {parties}
                    </Text>
                )}
                {meta && (
                    <Text
                        className={cn(
                            'text-caption',
                            item.urgent
                                ? 'text-destructive'
                                : 'text-muted-foreground',
                        )}
                        // A deadline is scanned down a column, not read
                        // (DESIGN.md §5 point 4).
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {meta}
                    </Text>
                )}
                {/* The only one-tap action the queue offers: the row already
                    carries the whole decision and withdrawing is reversible. */}
                {quickAction === 'cancel-proposal' && (
                    <View className="pt-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onPress={onCancelProposal}
                        >
                            Wycofaj propozycję
                        </Button>
                    </View>
                )}
            </View>
            {href && (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            )}
        </>
    );

    const rowClassName =
        'min-h-[44px] flex-row items-center gap-3 border-b border-border px-5 py-3';

    if (href) {
        return (
            <Pressable
                accessible
                accessibilityRole="button"
                accessibilityLabel={spoken}
                onPress={() => router.push(href as never)}
                className={cn(rowClassName, 'active:bg-muted')}
            >
                {content}
            </Pressable>
        );
    }

    return (
        <View
            // A row holding a button keeps its children reachable one by one:
            // merging them into a single element would hide the button from a
            // screen reader.
            accessible={!quickAction}
            accessibilityLabel={quickAction ? undefined : spoken}
            className={rowClassName}
        >
            {content}
        </View>
    );
}
