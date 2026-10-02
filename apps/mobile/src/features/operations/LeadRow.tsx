import { Linking, Pressable, View } from 'react-native';

import { Mail, Phone, type LucideIcon } from 'lucide-react-native';
import Animated, {
    FadeIn,
    FadeOut,
    LinearTransition,
} from 'react-native-reanimated';

import { Button, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDateTime, warsawParts } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useMotion } from '@/theme/motion';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

import { type StudentLead, type StudentLeadStatus } from './studentLeads';

// A row leaves the open segment mid-list, not at the end. Reduced motion holds
// it at its resting value rather than scaling the transition down.
const LIST_TRANSITION_MS = 200;

const DAY_MS = 86_400_000;

// Somebody who wrote on Monday and heard nothing by Thursday has signed up
// wherever they were called back from.
const STALE_AFTER_DAYS = 2;

/** The words beside the stripe say the same thing, because a queue worked in sunlight has no colour. */
const TONE: Record<StudentLeadStatus, keyof ThemeColors> = {
    NEW: 'warning',
    CONTACTED: 'info',
    CLOSED: 'border',
};

/** Calendar days between the inquiry and today, on the school's clock. */
export function daysWaiting(iso: string, today: Date): number {
    const created = new Date(iso);
    if (Number.isNaN(created.getTime())) return 0;
    return Math.max(0, warsawDayNumber(today) - warsawDayNumber(created));
}

function warsawDayNumber(date: Date): number {
    const { year, month, day } = warsawParts(date);
    return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

// Days rather than a timestamp: nobody converts "02.08, 04:01" into "twelve
// days ago" with a phone ringing, and the day count orders the whole list.
export function describeWait(days: number): string {
    if (days === 0) return 'dziś';
    if (days === 1) return 'wczoraj';
    return `${days} ${plural(days, 'dzień', 'dni', 'dni')}`;
}

// The category and the exact minute are what tell two inquiries from the same
// day apart, and what a school quotes back on the phone.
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

// Intake enforces "at least one", not "exactly one", so a lead can carry both a
// phone and an e-mail and both are offered, as in the web panel.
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

// The target is this line and nothing else: with the row body pressable,
// reading the quoted message meant ringing the person who wrote it.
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

// Contact is one tap on the channel itself, which leaves the status decisions
// as the only buttons and lets the list be read as a ranking.
export function LeadRow({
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

                {/* Unclipped: the message is the whole inquiry (up to a thousand characters),
                    and this row is the only place that renders it. */}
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
