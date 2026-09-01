import { FlatList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    ScreenHeader,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { ReviewRow } from '@/features/reviews/ReviewRow';
import { fetchSchoolReviews } from '@/features/reviews/api';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * What learners said about the school. Concrete route overriding the [section]
 * placeholder for the 'opinie' slug; the deep link is guarded on the reviews
 * section.
 *
 * The rating overview used to be a card above the list. It is three numbers
 * about the list rather than an entry in it, so it belongs in the header, where
 * it is read before any scrolling and costs no vertical space of its own.
 * Moderation counts join it only when there is something to moderate.
 */
export default function SchoolReviewsScreen() {
    const access = useSchoolAccess('reviews:view');
    const schoolUuid = access.schoolUuid;

    const reviews = useQuery({
        queryKey: ['school-reviews', schoolUuid],
        queryFn: () => fetchSchoolReviews(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(reviews.error);

    const items = reviews.data?.items ?? [];
    const summary = reviews.data?.summary;
    const awaiting = (summary?.pendingCount ?? 0) + (summary?.hiddenCount ?? 0);

    return (
        <Screen
            edges={['bottom']}
            className={cn(
                (access.status !== 'ready' || !access.allowed) && 'px-5 pt-4',
            )}
        >
            <Stack.Screen options={{ title: 'Opinie' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do opinii szkoły."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Opinie"
                    stats={
                        // "0,0 / 5" from an empty list is a rating nobody gave.
                        summary && summary.allCount > 0
                            ? [
                                  // The backend averages public reviews only,
                                  // so a school whose every opinion is hidden
                                  // has `allCount` rows and an average of
                                  // zero. Gating the rating on the population
                                  // it was computed from keeps the header from
                                  // printing a mark nobody gave.
                                  ...(summary.publicCount > 0
                                      ? [
                                            {
                                                label: 'Ocena',
                                                value: `${summary.averageRating
                                                    .toFixed(1)
                                                    .replace('.', ',')} / 5`,
                                            },
                                        ]
                                      : []),
                                  {
                                      label: 'Opinie',
                                      value: String(summary.allCount),
                                  },
                                  ...(awaiting > 0
                                      ? [
                                            {
                                                label: 'Niepubliczne',
                                                value: String(awaiting),
                                            },
                                        ]
                                      : []),
                              ]
                            : []
                    }
                />

                <View
                    className={cn(
                        'flex-1',
                        (reviews.isLoading || !!reviews.error) && 'px-5 pt-4',
                    )}
                >
                    <QueryState
                        isLoading={reviews.isLoading}
                        isError={!!reviews.error}
                        onRetry={reviews.refetch}
                        errorText="Nie udało się wczytać opinii."
                    >
                        <FlatList
                            className="flex-1"
                            data={items}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item, index }) => (
                                <ReviewRow
                                    review={item}
                                    first={index === 0}
                                    last={index === items.length - 1}
                                />
                            )}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 24 }}
                            onRefresh={reviews.refetch}
                            refreshing={reviews.isRefetching}
                            ListFooterComponent={
                                <View className="px-5">
                                    <ListTruncationNotice
                                        shown={items.length}
                                        total={reviews.data?.totalCount ?? 0}
                                        nouns={{
                                            one: 'opinii',
                                            few: 'opinii',
                                            many: 'opinii',
                                        }}
                                    />
                                </View>
                            }
                            ListEmptyComponent={
                                <View className="px-5 pt-6">
                                    <EmptyState
                                        icon={Star}
                                        title="Brak opinii"
                                        description="Ta szkoła nie ma jeszcze żadnych opinii."
                                    />
                                </View>
                            }
                        />
                    </QueryState>
                </View>
            </SchoolGate>
        </Screen>
    );
}
