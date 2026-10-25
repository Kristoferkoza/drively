import { View } from 'react-native';

import { Star } from 'lucide-react-native';

import { formatRating } from '@/features/discovery/SchoolReviewRow';
import { useThemeColors } from '@/theme/useThemeColors';

const STARS = [1, 2, 3, 4, 5];

// Five stars filled up to the (rounded) rating. The numeric value is exposed to
// screen readers so the rating is not conveyed by the star shapes alone.
export function StarRating({
    value,
    size = 16,
}: {
    value: number;
    size?: number;
}) {
    const colors = useThemeColors();
    const filled = Math.round(value);

    return (
        <View
            className="flex-row gap-0.5"
            accessible
            accessibilityLabel={`Ocena ${formatRating(value)} na 5`}
        >
            {STARS.map((star) => {
                const on = star <= filled;
                return (
                    <Star
                        key={star}
                        size={size}
                        color={on ? colors.warning : colors['muted-foreground']}
                        fill={on ? colors.warning : 'transparent'}
                    />
                );
            })}
        </View>
    );
}
