import { useState } from 'react';
import { Linking, Pressable, SectionList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Mail,
    MessageSquare,
    Phone,
    type LucideIcon,
} from 'lucide-react-native';
import Animated, {
    FadeIn,
    FadeOut,
    LinearTransition,
} from 'react-native-reanimated';

import {
    Button,
    EmptyState,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchStudentLeads,
    setStudentLeadStatus,
    type StudentLead,
    type StudentLeadList,
    type StudentLeadStatus,
} from '@/features/operations/studentLeads';
import { cn } from '@/lib/cn';
import { formatDateTime, warsawParts } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useMotion } from '@/theme/motion';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

/**
 * A row leaves the open segment the moment it is closed, mid-list rather
 * than at the end. Reduced motion holds it at its resting value instead of
 * scaling the transition down (DESIGN.md), same rule the scroll-driven
 * header already applies.
 */
const LIST_TRANSITION_MS = 200;

type LeadView = 'open' | 'closed';

const VIEWS: readonly { value: LeadView; label: string }[] = [
    { value: 'open', label: 'Otwarte' },
    { value: 'closed', label: 'Zamknięte' },
];

const DAY_MS = 86_400_000;

/**
 * Two days is the line the desk draws itself: somebody who wrote on Monday and
 * heard nothing by Thursday has already signed up wherever they were called
 * back from.
 */
const STALE_AFTER_DAYS = 2;

/**
 * The stripe ranks a row before it is read. The words beside it say the same
 * thing, because a queue worked in sunlight has no colour (DESIGN.md §5).
 */
const TONE: Record<StudentLeadStatus, keyof ThemeColors> = {
    NEW: 'warning',
    CONTACTED: 'info',
    CLOSED: 'border',
};

type LeadSection = { key: string; title: string; data: StudentLead[] };

/**
 * Inquiries waiting for an answer (L26-MOB-C02 slice 2/3).
 *
 * Every other operations queue is about somebody the school already has. This
 * one is about somebody it does not: an unanswered inquiry is a person asking
 * three other schools the same question, and the cost of leaving it until
 * tomorrow is a customer rather than a complaint.
 *
 * Which is why the phone gets the thing a desk does not need: every channel the
 * person left is one tap away, and the status moves in one tap beside them.
 *
 * The screen answers one question, "who has been waiting longest", so the order
 * is the answer: unanswered first, oldest at the top, with the days counting
 * down beside the names. The hero carries the size of the queue and the worst
 * wait in it. The version before this one opened on a stack of identical cards,
 * every one of them carrying the same four buttons, with no number anywhere.
 */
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
            queryClient.setQueryData<StudentLeadList>(queryKey, (cached) =>
                mergeStatusChange(cached, list, includeClosed),
            );
        },
        onError: () =>
            setError('Nie udało się zapisać zmiany. Spróbuj ponownie.'),
    });

    const today = new Date();
    const all = leads.data?.leads ?? [];
    // The hero reports the work, not the segment being read: looking through
    // closed inquiries does not mean the open queue stopped existing.
    const open = all.filter((lead) => lead.status !== 'CLOSED');

    const sections = buildSections(all, view);
    // `placeholderData` hands the previous segment's answer to the new key, so
    // the query reports success while this segment's fetch is still out and the
    // payload on screen belongs to the other one. For the reader that is the
    // same wait as the first load, and "nothing was ever closed" said for the
    // length of a round trip is a false statement rather than a stale one. An
    // error is not a wait, so it wins over the skeleton.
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
                    // print itself over the rows; Android does not stick them
                    // at all, and one behaviour on both platforms is worth more
                    // here than the iOS convention.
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

                            {/* The wait and the failure sit above the rows
                                rather than inside `ListEmptyComponent`: with
                                `placeholderData` a failed refetch leaves a list
                                that is not empty, and an error nobody is shown
                                is an error nobody can retry. The rows below are
                                the fourth state and the list owns the empty
                                one, so this branch has no children of its own. */}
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
                        <Text
                            className="text-dense text-destructive"
                            accessibilityRole="alert"
                        >
                            {error}
                        </Text>
                    </View>
                )}
            </SchoolGate>
        </Screen>
    );
}

/**
 * Fold the answer to a status change into the segment being read.
 *
 * The PATCH carries no `zamkniete` flag, so the list it answers with never
 * holds a closed inquiry. Written straight into the closed segment's key, that
 * answer deletes every other closed row from the cache and the screen then
 * states that nothing was ever closed. The answer is authoritative about the
 * open rows and about both counters, so those are taken from it; the closed
 * rows it does not mention are the ones already on screen, and they stay there
 * until the next fetch replaces them.
 */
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

/**
 * The three numbers beside the headline, and none at all until the school's own
 * answer arrives: a zero drawn over the skeleton reads as an empty queue rather
 * than as one nobody has counted yet.
 *
 * The longest wait is measured over the unanswered inquiries alone, which is the
 * rule a row marks "pilne" by. Reducing over the contacted ones as well would
 * let the hero name a forty-day wait with no urgent row anywhere under it,
 * because the clock stops the moment somebody calls back.
 */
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

/**
 * The hero says how much work is on the desk rather than what the route is
 * called: the native header above it already says "Zapytania". Before the first
 * answer arrives it asks the question instead of stating a number the screen
 * does not have yet.
 */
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

/**
 * One section per status, in the order the desk works them.
 *
 * The order array is also the filter: the open segment never builds a closed
 * section, so a closed inquiry arriving in the payload (the PATCH answers with
 * the whole list) cannot appear under "Otwarte".
 *
 * Section titles come from the backend's own `statusLabel`, so the school reads
 * the same word here as in the web panel instead of one this screen invented.
 */
function buildSections(leads: StudentLead[], view: LeadView): LeadSection[] {
    const order: StudentLeadStatus[] =
        view === 'closed' ? ['CLOSED'] : ['NEW', 'CONTACTED'];

    return order
        .map((status) => leads.filter((lead) => lead.status === status))
        .filter((group) => group.length > 0)
        .map((group) => ({
            key: group[0].status,
            title: group[0].statusLabel,
            // Safe to sort in place: `filter` already handed back a new array.
            data: group.sort(compareLeads),
        }));
}

/**
 * Oldest first while somebody is still waiting, so the top row is the person
 * who has waited longest and the day column under it counts down: the order is
 * legible rather than merely claimed. Closed inquiries turn around, because
 * that list is looked things up in instead of worked from the top.
 */
function compareLeads(a: StudentLead, b: StudentLead): number {
    if (a.status === 'CLOSED') return decidedAt(b) - decidedAt(a);
    return Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

const decidedAt = (lead: StudentLead) =>
    Date.parse(lead.handledAt ?? lead.createdAt);

/** Calendar days between the inquiry and today, on the school's clock. */
function daysWaiting(iso: string, today: Date): number {
    const created = new Date(iso);
    if (Number.isNaN(created.getTime())) return 0;
    return Math.max(0, warsawDayNumber(today) - warsawDayNumber(created));
}

function warsawDayNumber(date: Date): number {
    const { year, month, day } = warsawParts(date);
    return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

/**
 * The wait in the words a desk uses. Days rather than a timestamp: nobody at
 * the counter converts "02.08, 04:01" into "twelve days ago" while a phone is
 * ringing, and the number is what the whole list is ordered by.
 */
function describeWait(days: number): string {
    if (days === 0) return 'dziś';
    if (days === 1) return 'wczoraj';
    return `${days} ${plural(days, 'dzień', 'dni', 'dni')}`;
}

/**
 * Which inquiry this is, as opposed to how urgent it is.
 *
 * The relative wait beside the name ranks the row; the licence category and the
 * exact minute the inquiry arrived are what tell two of them from the same day
 * apart, and what a school quotes back to the person on the phone. Both are in
 * the payload and neither has anywhere else on the screen to be read.
 */
function describeArrival(lead: StudentLead): string {
    const arrived = formatDateTime(lead.createdAt);
    return lead.category ? `kat. ${lead.category} · ${arrived}` : arrived;
}

type LeadChannel = {
    icon: LucideIcon;
    /** The verb a screen reader needs, because the value alone is the label. */
    action: string;
    value: string;
    url: string;
};

/**
 * Every way this person left to be reached, in the order a desk tries them.
 *
 * The rule the intake enforces is "at least one", not "exactly one": the public
 * form offers the phone and the e-mail together, and the database constraint
 * accepts both. Which one to use is the front desk's decision, so both are
 * shown and both open; hiding the e-mail behind a filled phone field loses an
 * address the school was given on purpose, and the web panel shows both.
 */
function contactChannels(lead: StudentLead): LeadChannel[] {
    const channels: LeadChannel[] = [];

    if (lead.phone) {
        channels.push({
            icon: Phone,
            action: 'Zadzwoń do',
            value: lead.phone,
            url: `tel:${lead.phone.replace(/\s/g, '')}`,
        });
    }

    if (lead.email) {
        channels.push({
            icon: Mail,
            action: 'Napisz do',
            value: lead.email,
            url: `mailto:${lead.email}`,
        });
    }

    return channels;
}

/**
 * One channel, as the thing you press to open it.
 *
 * The target is this line and nothing else. With the whole row body pressable,
 * reading the quoted message meant ringing the person who wrote it, and nothing
 * stands between a tap and the dialler.
 */
function ContactLink({
    channel,
    name,
}: {
    channel: LeadChannel;
    name: string;
}) {
    const colors = useThemeColors();
    const Icon = channel.icon;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${channel.action} ${name}, ${channel.value}`}
            onPress={() => void Linking.openURL(channel.url)}
            className="min-h-[44px] max-w-full flex-row items-center gap-1.5 active:opacity-70"
        >
            {/* The icon names the channel, so the colour is not what tells a
                phone number from an e-mail address. */}
            <Icon size={14} color={colors.primary} />
            <Text
                numberOfLines={1}
                className="shrink text-dense text-link"
                style={{ fontVariant: ['tabular-nums'] }}
            >
                {channel.value}
            </Text>
        </Pressable>
    );
}

/**
 * One inquiry, as a row ranked by how long it has been waiting.
 *
 * It used to be a card carrying four buttons: two for contact, two for status,
 * the same four under every inquiry, which made the tenth one look exactly as
 * urgent as the first. The contact is still one tap, but on the channel itself
 * rather than on the row, which leaves the decisions as the only buttons and
 * lets the list be read as a ranking.
 */
function LeadRow({
    lead,
    today,
    busy,
    onStatus,
}: {
    lead: StudentLead;
    today: Date;
    busy: boolean;
    onStatus: (status: StudentLeadStatus) => void;
}) {
    const colors = useThemeColors();
    const motion = useMotion();
    const days = daysWaiting(lead.createdAt, today);
    // Only an unanswered inquiry can go stale: once somebody called back, the
    // clock this row was running against has stopped.
    const stale = lead.status === 'NEW' && days > STALE_AFTER_DAYS;
    const channels = contactChannels(lead);

    return (
        <Animated.View
            layout={
                motion.enabled
                    ? LinearTransition.duration(LIST_TRANSITION_MS)
                    : undefined
            }
            entering={
                motion.enabled ? FadeIn.duration(LIST_TRANSITION_MS) : undefined
            }
            exiting={
                motion.enabled
                    ? FadeOut.duration(LIST_TRANSITION_MS)
                    : undefined
            }
            className="flex-row gap-3 border-b border-border px-5 py-3"
        >
            <View
                testID="lead-tone"
                aria-hidden
                className="w-1 rounded-sm"
                style={{
                    backgroundColor:
                        colors[stale ? 'destructive' : TONE[lead.status]],
                    // A stripe as tall as its row, not a dot: the row is the
                    // unit, so the signal spans it.
                    minHeight: 40,
                }}
            />

            <View className="flex-1 gap-1">
                <View className="flex-row items-baseline gap-2">
                    <Text weight="bold" numberOfLines={1} className="flex-1">
                        {lead.name}
                    </Text>
                    {/* The word carries the urgency and the stripe repeats it,
                        so the ranking survives being read without colour. */}
                    {stale && (
                        <Text className="text-caption text-destructive">
                            pilne
                        </Text>
                    )}
                    <Text
                        className={cn(
                            'text-caption',
                            stale
                                ? 'text-destructive'
                                : 'text-muted-foreground',
                        )}
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {describeWait(days)}
                    </Text>
                </View>

                <Text
                    className="text-caption text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {describeArrival(lead)}
                </Text>

                {/* A seat queue and a plain question are two different asks, and
                    only one of them ends when somebody calls back. */}
                {lead.isWaitingForSeat && lead.offerName && (
                    <Text className="text-dense" numberOfLines={1}>
                        {`Czeka na miejsce: ${lead.offerName}`}
                    </Text>
                )}

                {/* Unclipped. The message is the whole inquiry, the
                    backend stores up to a thousand characters, and this row is
                    the only place in the app that renders it: no detail route,
                    no expand. Two lines held about a hundred characters, so
                    the questions a person actually asked ended mid-sentence. */}
                {lead.message && (
                    <Text className="text-dense">{`„${lead.message}”`}</Text>
                )}

                {/* The reason this screen is worth having on a phone: whatever
                    the learner left to be reached by is one tap from here. */}
                {channels.length > 0 && (
                    <View className="flex-row flex-wrap gap-x-4">
                        {channels.map((channel) => (
                            <ContactLink
                                key={channel.url}
                                channel={channel}
                                name={lead.name}
                            />
                        ))}
                    </View>
                )}

                {lead.handledAt && (
                    <Text
                        className="text-caption text-muted-foreground"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {`Obsłużone ${formatDateTime(lead.handledAt)}${
                            lead.handledByName ? ` · ${lead.handledByName}` : ''
                        }`}
                    </Text>
                )}

                <View className="flex-row flex-wrap gap-2 pt-1">
                    {lead.status === 'NEW' && (
                        <Button
                            size="sm"
                            disabled={busy}
                            onPress={() => onStatus('CONTACTED')}
                        >
                            Skontaktowano się
                        </Button>
                    )}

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
                        // Quiet only while a louder decision stands beside it:
                        // on an inquiry somebody has already called, closing is
                        // the whole remaining decision.
                        <Button
                            variant={
                                lead.status === 'NEW' ? 'ghost' : 'outline'
                            }
                            size="sm"
                            disabled={busy}
                            onPress={() => onStatus('CLOSED')}
                        >
                            Zamknij
                        </Button>
                    )}
                </View>
            </View>
        </Animated.View>
    );
}
