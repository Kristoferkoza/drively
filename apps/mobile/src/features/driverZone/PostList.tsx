import { useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Input,
    ListTruncationNotice,
    QueryState,
} from '@/components/ui';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { driverZoneRoutes } from '@/lib/routes';

import { PostColumnHeader, PostLead, PostRow } from './PostEntry';
import { fetchDriverZonePosts, type DriverZonePostKind } from './api';

// Shared by the materials and legal-update screens: the two differ in what they
// hold, not in how somebody reads them. The request sorts newest first, so the first
// entry keeps the card. A search answers with results only, so nothing is promoted.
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
        queryKey: keys.driverZone.posts(kind, debouncedSearch),
        queryFn: () => fetchDriverZonePosts(kind, debouncedSearch),
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(posts.error);

    const hasSearch = !!debouncedSearch;
    const items = posts.data?.items ?? [];
    const lead = hasSearch ? undefined : items[0];
    const rows = hasSearch ? items : items.slice(1);

    const clearSearch = () => {
        setSearch('');
        setDebouncedSearch('');
    };

    return (
        <View className="flex-1 gap-4">
            {/*
             * No magnifier glyph in front of it. Nothing in this app calls
             * `cssInterop` on lucide, so `className` on an icon reaches
             * nothing: the one that used to sit here was drawn in the library
             * fallback colour rather than in `muted-foreground`.
             */}
            <Input
                placeholder={searchPlaceholder}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                value={search}
                onChangeText={setSearch}
                accessibilityLabel={searchPlaceholder}
            />

            <QueryState
                skeleton="list"
                loadingLabel="Wczytuję treści"
                isLoading={posts.isLoading}
                isError={!!posts.error}
                onRetry={posts.refetch}
                errorText="Nie udało się wczytać treści."
            >
                <View className="flex-1">
                    {lead && (
                        <View className="pb-5">
                            <PostLead
                                post={lead}
                                onPress={() =>
                                    router.push(
                                        driverZoneRoutes.post.format({
                                            uuid: lead.uuid,
                                        }),
                                    )
                                }
                            />
                        </View>
                    )}

                    {/*
                     * Beside the list, not inside its ListHeaderComponent: a
                     * header that scrolls off with the first screenful stops
                     * naming the bare values under it, while the rows keep
                     * going for up to a hundred entries.
                     */}
                    {rows.length > 0 && (
                        <PostColumnHeader
                            title={hasSearch ? 'Wyniki' : 'Wcześniejsze'}
                            kind={kind}
                        />
                    )}

                    <FlatList
                        // The gutter the screen puts on its content, given back, so
                        // the hairlines run edge to edge. The bleed rides on the
                        // scroll view: a negative margin on a row would be clipped.
                        className="-mx-5 flex-1"
                        data={rows}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item, index }) => (
                            <PostRow
                                post={item}
                                last={index === rows.length - 1}
                                onPress={() =>
                                    router.push(
                                        driverZoneRoutes.post.format({
                                            uuid: item.uuid,
                                        }),
                                    )
                                }
                            />
                        )}
                        showsVerticalScrollIndicator={false}
                        onRefresh={posts.refetch}
                        refreshing={posts.isRefetching}
                        ListFooterComponent={
                            items.length > 0 ? (
                                <View className="px-5">
                                    <ListTruncationNotice
                                        shown={items.length}
                                        total={posts.data?.totalCount ?? 0}
                                        nouns={nouns}
                                    />
                                </View>
                            ) : null
                        }
                        ListEmptyComponent={
                            // Nothing published and nothing matching are different
                            // facts; only one is fixed by clearing the search. With
                            // a single entry an empty state would deny the card.
                            lead ? null : (
                                <EmptyState
                                    icon={BookOpen}
                                    title={
                                        hasSearch ? 'Brak wyników' : emptyTitle
                                    }
                                    description={
                                        hasSearch
                                            ? 'Nic nie pasuje do tej frazy. Spróbuj innego słowa.'
                                            : emptyDescription
                                    }
                                    action={
                                        hasSearch ? (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onPress={clearSearch}
                                            >
                                                Wyczyść wyszukiwanie
                                            </Button>
                                        ) : undefined
                                    }
                                />
                            )
                        }
                    />
                </View>
            </QueryState>
        </View>
    );
}
