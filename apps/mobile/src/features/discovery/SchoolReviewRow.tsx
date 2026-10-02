import { View } from 'react-native';

import { Star } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { type SchoolDetail } from './api';

// The author and the date come down with every review: a rating nobody signed
// and nobody dated is what a reader discounts before trusting an average.
export function ReviewRow({
    review,
    last,
}: {
    review: SchoolDetail['reviews'][number];
    last: boolean;
}) {
    const colors = useThemeColors();
    const meta = [
        review.authorName || 'Kursant',
        review.createdAt ? formatDate(review.createdAt) : null,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <View
            className={cn('gap-1 px-5 py-3', !last && 'border-b border-border')}
        >
            <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-1">
                    <Star size={14} color={colors.primary} />
                    <Text
                        weight="bold"
                        className="text-dense"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {formatRating(review.rating)}
                    </Text>
                </View>
                <Text
                    className="shrink text-right text-caption text-muted-foreground"
                    numberOfLines={1}
                    // Carries the date, which is scanned down the column with
                    // the ratings rather than read (DESIGN.md §5 point 4).
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {meta}
                </Text>
            </View>
            {review.comment !== '' && (
                <Text className="text-dense">{review.comment}</Text>
            )}
        </View>
    );
}

/** Polish writes a decimal with a comma: 4.5 is read as "4,5". */
export function formatRating(value: number): string {
    return value.toFixed(1).replace('.', ',');
}
