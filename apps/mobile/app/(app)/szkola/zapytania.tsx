import { useState } from 'react';
import { FlatList, Linking, Pressable, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchStudentLeads,
    setStudentLeadStatus,
    type StudentLead,
    type StudentLeadStatus,
} from '@/features/operations/studentLeads';
import { formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * Inquiries waiting for an answer (L26-MOB-C02 slice 2/3).
 *
 * Every other operations queue is about somebody the school already has. This
 * one is about somebody it does not: an unanswered inquiry is a person asking
 * three other schools the same question, and the cost of leaving it until
 * tomorrow is a customer rather than a complaint.
 *
 * Which is why the phone gets the two things a desk does not need: the call and
 * the e-mail as buttons, next to a status that moves in one tap.
 */
export default function SchoolStudentLeadsScreen() {
    const access = useSchoolAccess('students:manage');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [includeClosed, setIncludeClosed] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const queryKey = ['student-leads', schoolUuid, includeClosed];
    const leads = useQuery({
        queryKey,
        queryFn: () => fetchStudentLeads(schoolUuid as string, includeClosed),
        enabled: !!schoolUuid,
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(leads.error);

    const changeStatus = useMutation({
        mutationFn: ({
            lead,
            status,
        }: {
            lead: StudentLead;
            status: StudentLeadStatus;
        }) => setStudentLeadStatus(schoolUuid as string, lead.uuid, status),
        onSuccess: (list) => {
            setError(null);
            queryClient.setQueryData(queryKey, list);
        },
        onError: () =>
            setError('Nie udało się zapisać zmiany. Spróbuj ponownie.'),
    });

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Zapytania' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do zapytań kursantów."
            >
                <View className="flex-row items-center justify-between gap-3">
                    <Text className="text-sm text-muted-foreground">
                        {`Nowe: ${leads.data?.newCount ?? 0} · Czeka na miejsce: ${
                            leads.data?.waitingCount ?? 0
                        }`}
                    </Text>

                    <Pressable
                        onPress={() => setIncludeClosed((value) => !value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: includeClosed }}
                        accessibilityLabel="Pokaż zamknięte"
                        className={
                            includeClosed
                                ? 'min-h-11 justify-center rounded-full border border-primary bg-primary px-4'
                                : 'min-h-11 justify-center rounded-full border border-border px-4'
                        }
                    >
                        <Text
                            className={
                                includeClosed
                                    ? 'text-sm text-primary-foreground'
                                    : 'text-sm'
                            }
                            weight={includeClosed ? 'bold' : 'regular'}
                        >
                            Zamknięte
                        </Text>
                    </Pressable>
                </View>

                {error ? (
                    <Text
                        className="text-sm text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                ) : null}

                <QueryState
                    isLoading={leads.isLoading}
                    isError={!!leads.error}
                    onRetry={leads.refetch}
                    errorText="Nie udało się wczytać zapytań."
                >
                    <FlatList
                        className="flex-1"
                        data={leads.data?.leads ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => (
                            <StudentLeadCard
                                lead={item}
                                busy={changeStatus.isPending}
                                onStatus={(status) =>
                                    changeStatus.mutate({ lead: item, status })
                                }
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={leads.refetch}
                        refreshing={leads.isRefetching}
                        ListEmptyComponent={
                            <EmptyState
                                icon={MessageSquare}
                                title="Brak zapytań"
                                description={
                                    includeClosed
                                        ? 'Nikt jeszcze nie wysłał zapytania do tej szkoły.'
                                        : 'Nic nie czeka na odpowiedź. Zamknięte pokażesz przełącznikiem powyżej.'
                                }
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

const STATUS_BADGE = {
    NEW: 'warning',
    CONTACTED: 'pending',
    CLOSED: 'secondary',
} as const;

function StudentLeadCard({
    lead,
    busy,
    onStatus,
}: {
    lead: StudentLead;
    busy: boolean;
    onStatus: (status: StudentLeadStatus) => void;
}) {
    return (
        <Card className="gap-3">
            <View className="flex-row items-start gap-2">
                <Text weight="bold" className="flex-1">
                    {lead.name}
                </Text>
                <Badge variant={STATUS_BADGE[lead.status]}>
                    {lead.statusLabel}
                </Badge>
            </View>

            <Text className="text-sm text-muted-foreground">
                {`kat. ${lead.category || '—'} · ${formatDateTime(lead.createdAt)}`}
            </Text>

            {/* A seat queue and a plain question are two different asks, and
                only one of them ends when somebody calls back. */}
            {lead.isWaitingForSeat && lead.offerName ? (
                <Text className="text-sm">
                    {`Czeka na miejsce: ${lead.offerName}`}
                </Text>
            ) : null}

            {lead.message ? (
                <Text className="text-sm">{lead.message}</Text>
            ) : null}

            {/* The reason this screen is worth having on a phone: the learner
                left exactly one channel, and it is one tap away. */}
            <View className="flex-row flex-wrap gap-2">
                {lead.phone ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() =>
                            void Linking.openURL(
                                `tel:${lead.phone.replace(/\s/g, '')}`,
                            )
                        }
                    >
                        {`Zadzwoń: ${lead.phone}`}
                    </Button>
                ) : null}

                {lead.email ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() =>
                            void Linking.openURL(`mailto:${lead.email}`)
                        }
                    >
                        Napisz e-mail
                    </Button>
                ) : null}
            </View>

            <View className="flex-row flex-wrap gap-2">
                {lead.status === 'NEW' ? (
                    <Button
                        size="sm"
                        disabled={busy}
                        onPress={() => onStatus('CONTACTED')}
                    >
                        Skontaktowano się
                    </Button>
                ) : null}

                {lead.status === 'CLOSED' ? (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onPress={() => onStatus('NEW')}
                    >
                        Otwórz ponownie
                    </Button>
                ) : (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onPress={() => onStatus('CLOSED')}
                    >
                        Zamknij
                    </Button>
                )}
            </View>

            {lead.handledAt ? (
                <Text className="text-xs text-muted-foreground">
                    {`Obsłużone ${formatDateTime(lead.handledAt)}${
                        lead.handledByName ? ` · ${lead.handledByName}` : ''
                    }`}
                </Text>
            ) : null}
        </Card>
    );
}
