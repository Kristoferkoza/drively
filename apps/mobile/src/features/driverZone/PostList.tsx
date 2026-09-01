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
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

import { PostColumnHeader, PostLead, PostRow } from './PostEntry';
import { fetchDriverZonePosts, type DriverZonePostKind } from './api';

/**
 * A reading list of one kind (L26-MOB-E01).
 *
 * Shared by the materials screen and the legal updates screen: the two differ
 * in what they hold, not in how somebody reads them, and two copies of this
 * would drift apart at the first change to the empty state.
 *
 * It reads as a table rather than as a stack of identical cards. The request is
 * `sort=NEWEST`, so the first entry is the one somebody opened the screen for
 * and it keeps the card; everything older becomes a row, with the single fact
 * that tells the entries apart (a date, a duration) lined up in a column of its
 * own. A search answers with results only: the newest match is not "the
 * newest", so nothing is promoted while a phrase sits in the box.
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
                                    router.push(`/strefa-kierowcy/${lead.uuid}`)
                                }
                            />
                        </View>
                    )}

                    {/*
                     * Beside the list, not inside its ListHeaderComponent. The
                     * header is the only thing that says which date
                     * '07.08.2026' is, and the bare values keep going for up to
                     * a hundred rows: one that scrolls off with the first
                     * screenful stops answering exactly where the reader needs
                     * it. It sits under the lead card rather than above it,
                     * because "Wcześniejsze" names the rows, not that card.
                     */}
                    {rows.length > 0 && (
                        <PostColumnHeader
                            title={hasSearch ? 'Wyniki' : 'Wcześniejsze'}
                            kind={kind}
                        />
                    )}

                    <FlatList
                        // The gutter the screen puts on its content, given back,
                        // so the hairlines run edge to edge like every other
                        // row list here. The bleed rides on the scroll view:
                        // a negative margin on a row inside it would be
                        // clipped by it.
                        className="-mx-5 flex-1"
                        data={rows}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item, index }) => (
                            <PostRow
                                post={item}
                                last={index === rows.length - 1}
                                onPress={() =>
                                    router.push(`/strefa-kierowcy/${item.uuid}`)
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
                            // Nothing published and nothing matching are two
                            // different facts; only one is fixed by clearing
                            // the search box. With a single entry there are no
                            // rows left after the lead card, and an empty state
                            // under it would deny what it shows.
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
