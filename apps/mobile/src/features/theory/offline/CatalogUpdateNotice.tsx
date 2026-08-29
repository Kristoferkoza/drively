import { View } from 'react-native';

import { RefreshCw } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useThemeColors } from '@/theme/useThemeColors';

import type { CatalogChanges } from './catalog';

/**
 * That a newer catalog exists, and whether it is worth the download.
 *
 * The version and the date say which catalog the ministry publishes now; the
 * counts say what the learner actually gains. A notice with only a version
 * number asks somebody to spend hundreds of megabytes on faith.
 */
export function CatalogUpdateNotice({
    version,
    publishedAt,
    changes,
}: {
    version: string;
    publishedAt: string | null;
    changes: CatalogChanges;
}) {
    const colors = useThemeColors();
    const published = publishedAt
        ? ` z ${formatDate(toWarsawISODate(new Date(publishedAt)))}`
        : '';

    return (
        <View className="flex-row items-start gap-2 rounded-lg border border-border bg-muted p-3">
            <RefreshCw size={18} color={colors.primary} />
            <View className="flex-1 gap-0.5">
                <Text weight="bold" className="text-dense">
                    Jest nowsze wydanie katalogu: {version}
                    {published}
                </Text>
                <Text className="text-dense text-muted-foreground">
                    {describeChanges(changes)}
                </Text>
            </View>
        </View>
    );
}

function describeChanges(changes: CatalogChanges): string {
    if (changes.total === 0) {
        return 'Zmienił się tylko numer wydania, treść pytań jest ta sama. Aktualizacja niczego nie doda do nauki.';
    }

    const parts: string[] = [];
    if (changes.added > 0) parts.push(`nowe: ${changes.added}`);
    if (changes.edited > 0) parts.push(`zmienione: ${changes.edited}`);
    if (changes.removed > 0) parts.push(`wycofane: ${changes.removed}`);
    const noun = plural(changes.total, 'pytanie', 'pytania', 'pytań');
    return `Różnica wobec pobranej bazy: ${changes.total} ${noun} (${parts.join(', ')}).`;
}
