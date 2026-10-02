import { type ReactNode } from 'react';
import { View } from 'react-native';

import { type LucideIcon } from 'lucide-react-native';

import { Card, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { plural } from '@/lib/plural';

import { type CatalogManifest } from './api';
import { type CatalogChanges } from './catalog';

/** The glyph never carries the message alone: colour marks the tone, the sentence states it. */
export function Note({
    icon: Icon,
    color,
    marker = false,
    title,
    children,
}: {
    icon: LucideIcon;
    color: string;
    /** One card per screen carries it, the one that has to be acted on first. */
    marker?: boolean;
    /** A headline worth reading on its own; the body then explains it. */
    title?: string;
    children: ReactNode;
}) {
    return (
        <Card
            weight="quiet"
            marker={marker}
            className="flex-row items-start gap-3"
        >
            <View className="mt-0.5">
                <Icon size={18} color={color} aria-hidden />
            </View>
            <View className="flex-1 gap-0.5">
                {title ? (
                    <Text weight="bold" className="text-dense">
                        {title}
                    </Text>
                ) : null}
                <Text
                    className={cn(
                        'text-dense',
                        title && 'text-muted-foreground',
                    )}
                >
                    {children}
                </Text>
            </View>
        </Card>
    );
}

/** Which catalog the ministry publishes now, and from when. */
export function releaseHeadline(release: CatalogManifest['release']): string {
    const published = release.publishedAt
        ? ` z ${formatDate(toWarsawISODate(new Date(release.publishedAt)))}`
        : '';
    return `Jest nowsze wydanie katalogu: ${release.version}${published}`;
}

/** A version number alone asks somebody to spend hundreds of megabytes on faith. */
export function describeChanges(changes: CatalogChanges): string {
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
