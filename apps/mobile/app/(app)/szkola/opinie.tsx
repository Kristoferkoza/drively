import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ShieldOff, Star } from 'lucide-react-native';

import { Button, EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { ReviewCard } from '@/features/reviews/ReviewCard';
import { ReviewsSummary } from '@/features/reviews/ReviewsSummary';
import { fetchSchoolReviews } from '@/features/reviews/api';
import { canAccessSchoolSection } from '@/lib/permissions/sections';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// School reviews overview. Concrete route overriding the [section] placeholder
// for the 'opinie' slug. Deep link guarded on the reviews section. Filters and
// moderation actions (hide/publish) are later PRs (G19).
export default function SchoolReviewsScreen() {
    const { status, activeSchool, refetch } = useActiveSchool();
    const schoolUuid = activeSchool?.uuid;
    const allowed =
        !!activeSchool &&
        canAccessSchoolSection(activeSchool.permissions, 'reviews');

    const reviews = useQuery({
        queryKey: ['school-reviews', schoolUuid],
        queryFn: () => fetchSchoolReviews(schoolUuid as string),
        enabled: !!schoolUuid && allowed,
    });
    useAuthErrorSignOut(reviews.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Opinie' }} />

            {status === 'loading' ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : status === 'error' ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać danych szkoły.
                    </Text>
                    <Button variant="outline" size="sm" onPress={refetch}>
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : !activeSchool ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak szkoły"
                    description="Nie pracujesz obecnie w żadnej szkole."
                />
            ) : !allowed ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak dostępu"
                    description="Nie masz uprawnień do opinii szkoły."
                />
            ) : (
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
                        ListEmptyComponent={
                            <EmptyState
                                icon={Star}
                                title="Brak opinii"
                                description="Ta szkoła nie ma jeszcze żadnych opinii."
                            />
                        }
                    />
                </QueryState>
            )}
        </Screen>
    );
}
