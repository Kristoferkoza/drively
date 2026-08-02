import { FlatList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { ReviewCard } from '@/features/reviews/ReviewCard';
import { ReviewsSummary } from '@/features/reviews/ReviewsSummary';
import { fetchSchoolReviews } from '@/features/reviews/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School reviews overview. Concrete route overriding the [section] placeholder
// for the 'opinie' slug. Deep link guarded on the reviews section. Filters and
// moderation actions (hide/publish) are later PRs (G19).
export default function SchoolReviewsScreen() {
    const access = useSchoolAccess('reviews:view');
    const schoolUuid = access.schoolUuid;

    const reviews = useQuery({
        queryKey: ['school-reviews', schoolUuid],
        queryFn: () => fetchSchoolReviews(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(reviews.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Opinie' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do opinii szkoły."
            >
                <QueryState
                    isLoading={reviews.isLoading}
                    isError={!!reviews.error}
                    onRetry={reviews.refetch}
                    errorText="Nie udało się wczytać opinii."
                >
                    <FlatList
                        className="flex-1"
                        data={reviews.data?.items ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => <ReviewCard review={item} />}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={reviews.refetch}
                        refreshing={reviews.isRefetching}
                        ListHeaderComponent={
                            // Hide the "0.0" summary when there are no reviews —
                            // the empty state already says it all.
                            reviews.data &&
                            reviews.data.summary.allCount > 0 ? (
                                <ReviewsSummary
                                    summary={reviews.data.summary}
                                />
                            ) : null
                        }
                        ListFooterComponent={
                            <ListTruncationNotice
                                shown={reviews.data?.items.length ?? 0}
                                total={reviews.data?.totalCount ?? 0}
                                nouns={{
                                    one: 'opinii',
                                    few: 'opinii',
                                    many: 'opinii',
                                }}
                            />
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={Star}
                                title="Brak opinii"
                                description="Ta szkoła nie ma jeszcze żadnych opinii."
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
