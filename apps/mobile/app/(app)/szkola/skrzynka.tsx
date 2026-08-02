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
    const [error, setError] = useState<string | null>(null);

    const inbox = useQuery({
        queryKey: ['operations-inbox', schoolUuid],
        queryFn: () => fetchOperationsInbox(schoolUuid as string),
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

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Do zrobienia' }}
            />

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
                        <Pressable
                            key={option.key}
                            accessibilityRole="button"
                            accessibilityState={{
                                selected: option.key === queue,
                            }}
                            accessibilityLabel={option.label}
                            onPress={() => setQueue(option.key)}
                            className={
                                option.key === queue
                                    ? 'min-h-[40px] justify-center rounded-full border border-primary bg-primary px-4'
                                    : 'min-h-[40px] justify-center rounded-full border border-border bg-surface px-4 active:bg-muted'
                            }
                        >
                            <Text
                                weight="bold"
                                className={
                                    option.key === queue
                                        ? 'text-sm text-primary-foreground'
                                        : 'text-sm text-foreground'
                                }
                            >
                                {option.label}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>

                {error ? (
                    <Text
                        className="text-sm text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                ) : null}

                <QueryState
                    isLoading={inbox.isLoading}
                    isError={!!inbox.error}
                    onRetry={inbox.refetch}
                    errorText="Nie udało się wczytać skrzynki."
                >
                    {groups.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            title="Nic nie czeka"
                            description="Szkoła nie ma otwartych spraw operacyjnych. Nowe pojawią się tu same."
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
                {parties ? (
                    <Text className="text-sm text-muted-foreground">
                        {parties}
                    </Text>
                ) : null}
                {item.dueAt ? (
                    <Text className="text-xs text-muted-foreground">
                        {`Termin: ${formatDateTime(item.dueAt)}`}
                    </Text>
                ) : null}
                {item.urgent ? (
                    <Badge variant="destructive">Pilne</Badge>
                ) : null}
                {/* The only one-tap action the queue offers: the row already
                    carries the whole decision and withdrawing is reversible. */}
                {quickAction === 'cancel-proposal' ? (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onPress={onCancelProposal}
                    >
                        Wycofaj propozycję
                    </Button>
                ) : null}
            </View>
            {href ? (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            ) : null}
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
