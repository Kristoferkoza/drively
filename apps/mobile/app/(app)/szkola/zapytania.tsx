import { useState } from 'react';
import { SectionList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react-native';

import {
    EmptyState,
    FormError,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    LeadRow,
    daysWaiting,
    describeWait,
} from '@/features/operations/LeadRow';
import {
    fetchStudentLeads,
    setStudentLeadStatus,
    type StudentLead,
    type StudentLeadList,
    type StudentLeadStatus,
} from '@/features/operations/studentLeads';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

type LeadView = 'open' | 'closed';

const VIEWS: readonly { value: LeadView; label: string }[] = [
    { value: 'open', label: 'Otwarte' },
    { value: 'closed', label: 'Zamknięte' },
];

type LeadSection = { key: string; title: string; data: StudentLead[] };

// The screen answers who has been waiting longest, so the order is the answer:
// unanswered first, oldest at the top. Every channel the person left is one tap
// away, because an unanswered inquiry is a person asking three other schools.
export default function SchoolStudentLeadsScreen() {
    const access = useSchoolAccess('students:manage');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [view, setView] = useState<LeadView>('open');
    const [error, setError] = useState<string | null>(null);

    // The backend knows one flag rather than three states, so the closed
    // segment asks for the wider list and the sections below narrow it. The
    // query key stays the flag, not the segment: it is the same fetch.
    const includeClosed = view === 'closed';

    const queryKey = keys.leads.list(schoolUuid, includeClosed);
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
            queryClient.setQueryData<StudentLeadList>(queryKey, (cached) =>
                mergeStatusChange(cached, list, includeClosed),
            );
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zmienić statusu zapytania. Spróbuj ponownie.',
                }),
            ),
    });

    const today = new Date();
    const all = leads.data?.leads ?? [];
    // The hero reports the work, not the segment being read: looking through
    // closed inquiries does not mean the open queue stopped existing.
    const open = all.filter((lead) => lead.status !== 'CLOSED');

    const sections = buildSections(all, view);
    // `placeholderData` reports success while this segment's fetch is still
    // out, holding the other segment's payload, so treat that as a wait. An
    // error is not a wait and wins over the skeleton.
    const waiting =
        !leads.error &&
        sections.length === 0 &&
        (leads.isLoading || leads.isPlaceholderData);
    const unsettled = waiting || !!leads.error;

    return (
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Zapytania' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do zapytań kursantów."
            >
                <SectionList
                    className="flex-1"
                    sections={sections}
                    keyExtractor={(item) => item.uuid}
                    renderItem={({ item }) => (
                        <LeadRow
                            lead={item}
                            today={today}
                            busy={changeStatus.isPending}
                            onStatus={(status) =>
                                changeStatus.mutate({ lead: item, status })
                            }
                        />
                    )}
                    renderSectionHeader={({ section }) => (
                        <Label className="px-5 pb-2 pt-5">
                            {section.title}
                        </Label>
                    )}
                    // Nothing sits behind these headers, so a sticky one would
                    // print itself over the rows; Android does not stick them at
                    // all, and one behaviour on both platforms is worth more here.
                    stickySectionHeadersEnabled={false}
                    ListHeaderComponent={
                        <View>
                            <ScreenHeader
                                // No plate: this queue is not a licence
                                // category, and a letter borrowed from anything
                                // else on the screen would be decoration.
                                eyebrow="Przed zapisem"
                                title={headline(!!leads.data, open.length)}
                                stats={headerStats(leads.data, today)}
                            />

                            <View className="px-5 pt-5">
                                <SegmentedControl
                                    options={VIEWS}
                                    value={view}
                                    onChange={setView}
                                />
                            </View>

                            {/* Above the rows, not in `ListEmptyComponent`: with
                                `placeholderData` a failed refetch leaves a non-empty
                                list, and an unseen error cannot be retried. */}
                            {unsettled && (
                                <View className="px-5 pt-6">
                                    <QueryState
                                        skeleton="list"
                                        loadingLabel="Wczytuję zapytania"
                                        isLoading={waiting}
                                        isError={!!leads.error}
                                        onRetry={leads.refetch}
                                        errorText="Nie udało się wczytać zapytań."
                                    >
                                        {null}
                                    </QueryState>
                                </View>
                            )}
                        </View>
                    }
                    ListEmptyComponent={
                        unsettled ? null : (
                            <EmptyState
                                icon={MessageSquare}
                                title={
                                    view === 'closed'
                                        ? 'Brak zamkniętych'
                                        : 'Nikt nie czeka'
                                }
                                description={
                                    view === 'closed'
                                        ? 'Żadne zapytanie nie zostało jeszcze zamknięte.'
                                        : 'Nic nie czeka na odpowiedź. Zamknięte pokażesz przełącznikiem powyżej.'
                                }
                            />
                        )
                    }
                    contentContainerStyle={{ paddingBottom: 24 }}
                    showsVerticalScrollIndicator={false}
                    onRefresh={leads.refetch}
                    refreshing={leads.isRefetching}
                />

                {/* A failed status change is reported where the thumb is, not
                    at the top of a list the desk has already scrolled past. */}
                {error && (
                    <View className="border-t border-border bg-card px-5 py-3">
                        <FormError>{error}</FormError>
                    </View>
                )}
            </SchoolGate>
        </Screen>
    );
}

// The PATCH carries no closed flag, so its answer never holds a closed inquiry.
// Written straight into the closed segment's key it would wipe every closed row, so
// the open rows come from the answer and the closed ones stay until the next fetch.
function mergeStatusChange(
    cached: StudentLeadList | undefined,
    answer: StudentLeadList,
    includeClosed: boolean,
): StudentLeadList {
    if (!includeClosed || !cached) return answer;

    const named = new Set(answer.leads.map((lead) => lead.uuid));
    const stillClosed = cached.leads.filter(
        (lead) => lead.status === 'CLOSED' && !named.has(lead.uuid),
    );

    return { ...answer, leads: [...answer.leads, ...stillClosed] };
}

// No numbers until the answer arrives: a zero over the skeleton reads as an
// empty queue. The longest wait counts unanswered inquiries only, the same rule
// a row marks "pilne" by, so the hero cannot name a wait no row shows.
function headerStats(
    list: StudentLeadList | undefined,
    today: Date,
): { label: string; value: string }[] {
    if (!list) return [];

    const unanswered = list.leads.filter((lead) => lead.status === 'NEW');
    const longest = unanswered.reduce(
        (worst, lead) => Math.max(worst, daysWaiting(lead.createdAt, today)),
        0,
    );

    return [
        { label: 'Bez odpowiedzi', value: String(list.newCount) },
        { label: 'Czeka na miejsce', value: String(list.waitingCount) },
        {
            label: 'Najdłużej bez odpowiedzi',
            value: unanswered.length > 0 ? describeWait(longest) : 'brak',
        },
    ];
}

// The native header already says "Zapytania", so the hero says how much work is
// waiting, and asks the question until the first answer arrives.
function headline(loaded: boolean, openCount: number): string {
    if (!loaded) return 'Kto czeka';
    if (openCount === 0) return 'Nikt nie czeka';
    return `${openCount} ${plural(
        openCount,
        'osoba czeka',
        'osoby czekają',
        'osób czeka',
    )}`;
}

// The order array is also the filter, so a closed inquiry arriving in the PATCH
// answer cannot show up under "Otwarte". Titles are the backend's own
// `statusLabel`, the same word the web panel prints.
function buildSections(leads: StudentLead[], view: LeadView): LeadSection[] {
    const order: StudentLeadStatus[] =
        view === 'closed' ? ['CLOSED'] : ['NEW', 'CONTACTED'];

    return order.flatMap((status) => {
        // Safe to sort in place: `filter` already handed back a new array.
        const data = leads
            .filter((lead) => lead.status === status)
            .sort(compareLeads);
        const [sample] = data;
        return sample ? { key: status, title: sample.statusLabel, data } : [];
    });
}

// Oldest first while somebody is waiting, so the day column counts down. Closed
// inquiries turn around: that list is looked things up in, not worked through.
function compareLeads(a: StudentLead, b: StudentLead): number {
    if (a.status === 'CLOSED') return decidedAt(b) - decidedAt(a);
    return Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

const decidedAt = (lead: StudentLead) =>
    Date.parse(lead.handledAt ?? lead.createdAt);
