import { View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { BookOpen, Bookmark, Scale } from 'lucide-react-native';

import {
    Group,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { PostLead } from '@/features/driverZone/PostEntry';
import {
    fetchDriverZonePosts,
    fetchSavedMaterials,
} from '@/features/driverZone/api';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { driverZoneRoutes } from '@/lib/routes';

// A material is evergreen, a rule starts applying on a date and can expire on a
// reader who never opened it, so the newest legal update is the one card and the
// one marker. Both queries reuse the key their destination already owns.
export default function DriverZoneHubScreen() {
    const legalUpdates = useQuery({
        queryKey: keys.driverZone.posts('LEGAL_UPDATE', ''),
        queryFn: () => fetchDriverZonePosts('LEGAL_UPDATE', ''),
    });
    const saved = useQuery({
        queryKey: keys.driverZone.savedMaterials,
        queryFn: fetchSavedMaterials,
    });
    useAuthErrorSignOut(legalUpdates.error ?? saved.error);

    const newest = legalUpdates.data?.items[0];
    const savedCount = saved.data?.totalCount ?? 0;

    return (
        <Screen
            scroll
            edges={['top']}
            className="pb-6"
            onRefresh={() =>
                Promise.all([legalUpdates.refetch(), saved.refetch()])
            }
        >
            {/* No plate: a licence category is a fact about one course, and no
                single course owns this section. A letter put here to fill the
                square would be the decoration the plate exists to prevent. */}
            <ScreenHeader title="Strefa kierowcy" />

            {/* The answer, above everything that merely leads somewhere. It
                needs no label of its own: the card carries one, and its meta
                line says from when the rule applies, which is the fact that
                puts it above the rows. */}
            <View className="px-5 pt-5">
                <QueryState
                    isLoading={legalUpdates.isLoading}
                    isError={!!legalUpdates.error}
                    onRetry={legalUpdates.refetch}
                    loadingLabel="Wczytuję zmiany w przepisach"
                    errorText="Nie udało się wczytać zmian w przepisach."
                >
                    {newest ? (
                        <PostLead
                            post={newest}
                            onPress={() =>
                                router.push(
                                    driverZoneRoutes.post.format({
                                        uuid: newest.uuid,
                                    }),
                                )
                            }
                        />
                    ) : (
                        <Text className="text-dense text-muted-foreground">
                            Nie ma nowych zmian w przepisach. Materiały do nauki
                            czekają niżej.
                        </Text>
                    )}
                </QueryState>
            </View>

            <Group title="Przeglądaj">
                <NavRow
                    icon={BookOpen}
                    label="Materiały"
                    description="Poradniki i checklisty na każdy etap kursu"
                    onPress={() =>
                        router.push(driverZoneRoutes.materials.format())
                    }
                />
                <NavRow
                    icon={Scale}
                    label="Aktualności prawne"
                    description="Co się zmienia i od kiedy obowiązuje"
                    onPress={() => router.push(driverZoneRoutes.news.format())}
                />
                <NavRow
                    icon={Bookmark}
                    label="Zapisane"
                    description={describeSavedList(savedCount)}
                    onPress={() => router.push(driverZoneRoutes.saved.format())}
                    last
                />
            </Group>
        </Screen>
    );
}

/** In the description, not beside the chevron: a trailing mark would exist for sighted readers only. */
function describeSavedList(count: number): string {
    if (count === 0) return 'Materiały odłożone na później';

    const noun = plural(count, 'materiał', 'materiały', 'materiałów');
    return `${count} ${noun} na później`;
}
