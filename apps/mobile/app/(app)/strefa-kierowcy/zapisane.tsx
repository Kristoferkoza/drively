import { FlatList, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Bookmark } from 'lucide-react-native';

import {
    EmptyState,
    ListTruncationNotice,
    QueryState,
    Screen,
    ScreenHeader,
} from '@/components/ui';
import { PostColumnHeader, PostRow } from '@/features/driverZone/PostEntry';
import { fetchSavedMaterials } from '@/features/driverZone/api';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { driverZoneRoutes } from '@/lib/routes';

/** Materials only, because only a material can be saved. The mark is off: every row here is saved. */
export default function SavedMaterialsScreen() {
    const saved = useQuery({
        queryKey: keys.driverZone.savedMaterials,
        queryFn: fetchSavedMaterials,
    });
    useAuthErrorSignOut(saved.error);

    const items = saved.data?.items ?? [];

    return (
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Zapisane' }} />

            {/* The header the rest of the section carries. The count is the
                one fact a saved list has before anything is read, and it
                waits for the data: a zero drawn from a failed request would
                say the list is empty when the app has no idea. */}
            <ScreenHeader
                eyebrow="Strefa Kierowcy"
                title="Zapisane"
                stats={
                    saved.data
                        ? [{ label: 'Materiały', value: String(items.length) }]
                        : []
                }
            />

            <View className="flex-1 gap-4 px-5 pt-4">
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję zapisane materiały"
                    isLoading={saved.isLoading}
                    isError={!!saved.error}
                    onRetry={saved.refetch}
                    errorText="Nie udało się wczytać zapisanych materiałów."
                >
                    <View className="flex-1">
                        {items.length > 0 && (
                            <PostColumnHeader
                                title="Materiał"
                                kind="EDUCATIONAL_MATERIAL"
                            />
                        )}

                        <FlatList
                            className="-mx-5 flex-1"
                            data={items}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item, index }) => (
                                <PostRow
                                    post={item}
                                    showSaved={false}
                                    last={index === items.length - 1}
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
                            onRefresh={saved.refetch}
                            refreshing={saved.isRefetching}
                            ListFooterComponent={
                                items.length > 0 ? (
                                    <View className="px-5">
                                        <ListTruncationNotice
                                            shown={items.length}
                                            total={saved.data?.totalCount ?? 0}
                                            nouns={{
                                                one: 'materiału',
                                                few: 'materiałów',
                                                many: 'materiałów',
                                            }}
                                        />
                                    </View>
                                ) : null
                            }
                            ListEmptyComponent={
                                <EmptyState
                                    icon={Bookmark}
                                    title="Nic tu jeszcze nie ma"
                                    description="Zapisz materiał przy jego treści, a wróci tutaj, kiedy będziesz mieć chwilę."
                                />
                            }
                        />
                    </View>
                </QueryState>
            </View>
        </Screen>
    );
}
