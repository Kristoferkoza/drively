import { View } from 'react-native';

import { Card, Heading, Text } from '@/components/ui';

import { StarRating } from './StarRating';
import { type ReviewSummary } from './api';

// Rating overview card: average + star row + total, plus a moderation breakdown
// line when there is any non-public content (relevant to staff who moderate).
export function ReviewsSummary({ summary }: { summary: ReviewSummary }) {
    const hasModeration = summary.pendingCount > 0 || summary.hiddenCount > 0;

    return (
        <Card className="mb-3 gap-2">
            <View className="flex-row items-center gap-3">
                <Heading className="text-3xl">
                    {summary.averageRating.toFixed(1)}
                </Heading>
                <View className="gap-1">
                    <StarRating value={summary.averageRating} size={18} />
                    <Text className="text-sm text-muted-foreground">
                        {`Liczba opinii: ${summary.allCount}`}
                    </Text>
                </View>
            </View>

            {hasModeration ? (
                <Text className="text-xs text-muted-foreground">
                    {`Publiczne: ${summary.publicCount} · Oczekujące: ${summary.pendingCount} · Ukryte: ${summary.hiddenCount}`}
                </Text>
            ) : null}
        </Card>
    );
}
