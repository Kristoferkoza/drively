import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Bookmark } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
} from '@/components/ui';
import { PostCard } from '@/features/driverZone/PostCard';
import { fetchSavedMaterials } from '@/features/driverZone/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The reading list somebody built themselves (L26-MOB-E01).
 *
 * Holds materials only, because only a material can be saved: the backend has a
 * separate list for job offers, which the phone does not carry, and no way at
 * all to save a legal update.
 */
export default function SavedMaterialsScreen() {
    const saved = useQuery({
        queryKey: ['driver-zone-saved-materials'],
        queryFn: fetchSavedMaterials,
    });
    useAuthErrorSignOut(saved.error);

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Zapisane' }} />

            <QueryState
                isLoading={saved.isLoading}
                isError={!!saved.error}
                onRetry={saved.refetch}
                errorText="Nie udało się wczytać zapisanych materiałów."
            >
                <FlatList
                    className="flex-1"
                    data={saved.data?.items ?? []}
                    keyExtractor={(item) => item.uuid}
                    renderItem={({ item }) => (
                        <PostCard
                            post={item}
                            showSaved={false}
                            onPress={() =>
                                router.push(`/strefa-kierowcy/${item.uuid}`)
                            }
                        />
                    )}
                    ItemSeparatorComponent={() => <View className="h-3" />}
                    showsVerticalScrollIndicator={false}
                    onRefresh={saved.refetch}
                    refreshing={saved.isRefetching}
                    ListFooterComponent={
                        <ListTruncationNotice
                            shown={saved.data?.items.length ?? 0}
                            total={saved.data?.totalCount ?? 0}
                            nouns={{
                                one: 'materiału',
                                few: 'materiałów',
                                many: 'materiałów',
                            }}
                        />
                    }
                    ListEmptyComponent={
                        <EmptyState
                            icon={Bookmark}
                            title="Nic tu jeszcze nie ma"
                            description="Zapisz materiał przy jego treści, a wróci tutaj, kiedy będziesz mieć chwilę."
                        />
                    }
                />
            </QueryState>
        </Screen>
    );
}
