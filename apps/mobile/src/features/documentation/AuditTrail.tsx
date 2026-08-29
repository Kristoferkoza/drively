import { View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';

import { type LessonAuditEntry } from './api';

/**
 * Who touched this card, and when.
 *
 * Read-only by construction - an audit log a client could write would not be
 * one. It exists because the entry is destroyed after its retention period
 * while the trail survives, so this is what remains as dated proof that a
 * signature or a correction happened at all.
 *
 * The list is capped at thirty and says so when there is more. A trail that
 * silently shows the last thirty of two hundred is worse than one that admits
 * it, because it reads as the whole history.
 */
export function AuditTrail({
    entries,
    totalCount,
}: {
    entries: readonly LessonAuditEntry[];
    totalCount: number;
}) {
    if (entries.length === 0) return null;

    return (
        <Card className="gap-2">
            <Text weight="bold">Dziennik dostępów</Text>

            {entries.map((entry) => (
                <View key={entry.uuid} className="gap-0.5">
                    <Text className="text-dense">{entry.actionLabel}</Text>
                    <Text className="text-caption text-muted-foreground">
                        {[
                            entry.actorName,
                            entry.membershipPosition,
                            formatDateTime(entry.createdAt),
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </Text>
                </View>
            ))}

            {totalCount > entries.length && (
                <Text className="text-caption text-muted-foreground">
                    {`Pokazano ${entries.length} z ${totalCount} wpisów. Pełny dziennik jest w panelu szkoły.`}
                </Text>
            )}
        </Card>
    );
}
