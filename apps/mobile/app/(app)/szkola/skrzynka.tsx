import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    CheckCircle2,
    ChevronRight,
    ClipboardList,
    MessageSquare,
} from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    Chip,
    EmptyState,
    Heading,
    NavRow,
    QueryState,
    Screen,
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
import { formatDateTime } from '@/lib/date';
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
 */
export default function SchoolInboxScreen() {
    const access = useSchoolAccess('students:view');
    // The task list is gated on managing students, not viewing them: it is what
    // the front desk works from and its rows name learners.
    const canManageStudents = useSchoolAccess('students:manage').allowed;
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [queue, setQueue] = useState('all');
    // `null` = every time bucket, exactly like the "Wszystko" queue chip.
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

    const groups = inbox.data
        ? groupByBucket(filterByQueue(inbox.data.items, queue))
        : [];
    const bucketOptions = buildBucketFilterOptions(
        inbox.data?.counts.byBucket ?? [],
    );
    const isFiltered = queue !== 'all' || bucket !== null;
    // Only meaningful for "every bucket": once one bucket is picked, its own
    // real count from `bucketOptions` already fits inside the page limit.
    const hiddenBucketsNotice =
        bucket === null && inbox.data
            ? describeHiddenBucketsNotice(
                  inbox.data.items.length,
                  inbox.data.totalCount,
              )
            : null;

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ title: 'Do zrobienia' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do skrzynki operacyjnej szkoły."
            >
                {/*
                 * The inbox lists what the system noticed; office tasks are
                 * what somebody wrote down. Neither generates the other, so
                 * the second needs its own way in (L26-MOB-C02).
                 */}
                {canManageStudents && (
                    <>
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
                        />
                    </>
                )}

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-2 pb-4 pr-6"
                >
                    {QUEUES.map((option) => (
                        <Chip
                            key={option.key}
                            label={option.label}
                            selected={option.key === queue}
                            onPress={() => setQueue(option.key)}
                        />
                    ))}
                </ScrollView>

                {/*
                 * The buckets are sorted worst-first: a school with more
                 * overdue items than fit on one page never reaches "Dziś" at
                 * all under "Wszystko" (QA-MOBILE-018). This row's counts come
                 * from the unfiltered backend totals, not from the page that
                 * arrived, and picking one narrows the fetch to just it.
                 */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-2 pb-4 pr-6"
                >
                    <Chip
                        label="Wszystko"
                        selected={bucket === null}
                        onPress={() => setBucket(null)}
                    />
                    {bucketOptions.map((option) => (
                        <Chip
                            key={option.key}
                            label={`${option.label} (${option.count})`}
                            selected={option.key === bucket}
                            onPress={() => setBucket(option.key)}
                        />
                    ))}
                </ScrollView>

                {hiddenBucketsNotice && (
                    <Text className="text-sm text-muted-foreground">
                        {hiddenBucketsNotice}
                    </Text>
                )}

                {error && (
                    <Text
                        className="text-sm text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                )}

                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję skrzynkę spraw"
                    isLoading={inbox.isLoading}
                    isError={!!inbox.error}
                    onRetry={inbox.refetch}
                    errorText="Nie udało się wczytać skrzynki."
                >
                    {groups.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            title={
                                isFiltered
                                    ? 'Brak spraw dla wybranego filtra'
                                    : 'Nic nie czeka'
                            }
                            description={
                                isFiltered
                                    ? 'Zmień termin lub kolejkę, aby zobaczyć pozostałe sprawy.'
                                    : 'Szkoła nie ma otwartych spraw operacyjnych. Nowe pojawią się tu same.'
                            }
                        />
                    ) : (
                        <View className="gap-6">
                            {groups.map((group) => (
                                <View key={group.key} className="gap-3">
                                    <Heading className="text-lg">
                                        {`${group.label} (${group.items.length})`}
                                    </Heading>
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
                            ))}
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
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

    const card = (
        <Card className="flex-row items-center gap-3">
            <View className="flex-1 gap-1">
                <Text weight="bold">{item.title}</Text>
                {parties && (
                    <Text className="text-sm text-muted-foreground">
                        {parties}
                    </Text>
                )}
                {item.dueAt && (
                    <Text className="text-xs text-muted-foreground">
                        {`Termin: ${formatDateTime(item.dueAt)}`}
                    </Text>
                )}
                {item.urgent && <Badge variant="destructive">Pilne</Badge>}
                {/* The only one-tap action the queue offers: the row already
                    carries the whole decision and withdrawing is reversible. */}
                {quickAction === 'cancel-proposal' && (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onPress={onCancelProposal}
                    >
                        Wycofaj propozycję
                    </Button>
                )}
            </View>
            {href && (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            )}
        </Card>
    );

    if (!href) return card;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push(href as never)}
            className="active:opacity-70"
        >
            {card}
        </Pressable>
    );
}
