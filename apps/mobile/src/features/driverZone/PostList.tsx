import { useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { BookOpen, Search } from 'lucide-react-native';

import {
    EmptyState,
    Input,
    ListTruncationNotice,
    QueryState,
} from '@/components/ui';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

import { PostCard } from './PostCard';
import { fetchDriverZonePosts, type DriverZonePostKind } from './api';

/**
 * A reading list of one kind (L26-MOB-E01).
 *
 * Shared by the materials screen and the legal updates screen: the two differ
 * in what they hold, not in how somebody reads them, and two copies of this
 * would drift apart at the first change to the empty state.
 */
export function PostList({
    kind,
    emptyTitle,
    emptyDescription,
    searchPlaceholder,
    nouns,
}: {
    kind: DriverZonePostKind;
    emptyTitle: string;
    emptyDescription: string;
    searchPlaceholder: string;
    nouns: { one: string; few: string; many: string };
}) {
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // One request per pause in typing, not per letter.
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(timer);
    }, [search]);

    const posts = useQuery({
        queryKey: ['driver-zone-posts', kind, debouncedSearch],
        queryFn: () => fetchDriverZonePosts(kind, debouncedSearch),
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(posts.error);

    const hasSearch = !!debouncedSearch;

    return (
        <View className="flex-1 gap-4">
            <View className="flex-row items-center gap-2 rounded-md border border-border bg-card px-3">
                <Search size={18} className="text-muted-foreground" />
                <Input
                    className="flex-1 border-0 bg-transparent px-0"
                    placeholder={searchPlaceholder}
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={search}
                    onChangeText={setSearch}
                    accessibilityLabel={searchPlaceholder}
                />
            </View>

            <QueryState
                isLoading={posts.isLoading}
                isError={!!posts.error}
                onRetry={posts.refetch}
                errorText="Nie udało się wczytać treści."
            >
                <FlatList
                    className="flex-1"
                    data={posts.data?.items ?? []}
                    keyExtractor={(item) => item.uuid}
                    renderItem={({ item }) => (
                        <PostCard
                            post={item}
                            onPress={() =>
                                router.push(`/strefa-kierowcy/${item.uuid}`)
                            }
                        />
                    )}
                    ItemSeparatorComponent={() => <View className="h-3" />}
                    showsVerticalScrollIndicator={false}
                    onRefresh={posts.refetch}
                    refreshing={posts.isRefetching}
                    ListFooterComponent={
                        <ListTruncationNotice
                            shown={posts.data?.items.length ?? 0}
                            total={posts.data?.totalCount ?? 0}
                            nouns={nouns}
                        />
                    }
                    ListEmptyComponent={
                        // Nothing published and nothing matching are two
                        // different facts; only one is fixed by clearing the
                        // search box.
                        <EmptyState
                            icon={BookOpen}
                            title={hasSearch ? 'Brak wyników' : emptyTitle}
                            description={
                                hasSearch
                                    ? 'Nic nie pasuje do tej frazy. Spróbuj innego słowa.'
                                    : emptyDescription
                            }
                        />
                    }
                />
            </QueryState>
        </View>
    );
}
