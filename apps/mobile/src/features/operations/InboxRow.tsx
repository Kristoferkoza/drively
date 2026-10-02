import { View } from 'react-native';
import { router } from 'expo-router';

import { Button, NavRow, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';

import { type InboxItem } from './api';
import { describeParties, getItemHref, getQuickAction } from './buckets';

/** The urgent rows carry a stripe and say so in words, because a colour is not a status. */
export function InboxRow({
    item,
    busy,
    onCancelProposal,
}: {
    item: InboxItem;
    busy: boolean;
    onCancelProposal: () => void;
}) {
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

    return (
        <NavRow
            accessibilityLabel={spoken}
            // A row holding a button keeps its children reachable one by one:
            // merging them into a single element would hide the button.
            accessible={!quickAction}
            stripe={item.urgent ? 'destructive' : undefined}
            onPress={href ? () => router.push(href) : undefined}
        >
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
        </NavRow>
    );
}
