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
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The reading half of the driver zone (L26-MOB-E01).
 *
 * The web has the whole editorial machine here: submissions, moderation, author
 * tools, reporting. None of that is work anybody does standing at a bus stop, so
 * the phone takes what somebody reads and the desktop keeps what somebody edits.
 * That split is this row's scope, not a shortfall of it.
 *
 * The screen answers one question before it offers anywhere to go: has anything
 * in the law changed. A material is evergreen and keeps until Sunday, a rule
 * starts applying on a date and is the only thing in this section that can
 * expire on a reader who never opened it. So the newest legal update is the one
 * card and the one marker on the view, and the three lists are rows under it.
 *
 * It used to be a title, a paragraph explaining the section to somebody who had
 * just tapped into it, and three menu rows floating on the background: the same
 * screen as "Wiecej", one tab away, which is not what a reading section is.
 *
 * Both queries reuse the key their destination already owns: the aktualnosci
 * list asks for exactly ['driver-zone-posts', 'LEGAL_UPDATE', ''] with an empty
 * search box, and the saved screen for ['driver-zone-saved-materials']. So the
 * hub warms those caches instead of opening a second front on the same data,
 * saving a material still invalidates both from SaveMaterialButton, and nothing
 * is decided here: the request is sorted NEWEST and the impact level is worded
 * by the backend, the client only puts the first entry on top.
 */
export default function DriverZoneHubScreen() {
    const legalUpdates = useQuery({
        queryKey: ['driver-zone-posts', 'LEGAL_UPDATE', ''],
        queryFn: () => fetchDriverZonePosts('LEGAL_UPDATE', ''),
    });
    const saved = useQuery({
        queryKey: ['driver-zone-saved-materials'],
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
                                router.push(`/strefa-kierowcy/${newest.uuid}`)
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
                    onPress={() => router.push('/strefa-kierowcy/materialy')}
                />
                <NavRow
                    icon={Scale}
                    label="Aktualności prawne"
                    description="Co się zmienia i od kiedy obowiązuje"
                    onPress={() => router.push('/strefa-kierowcy/aktualnosci')}
                />
                <NavRow
                    icon={Bookmark}
                    label="Zapisane"
                    description={describeSavedList(savedCount)}
                    onPress={() => router.push('/strefa-kierowcy/zapisane')}
                    last
                />
            </Group>
        </Screen>
    );
}

/**
 * The one row that carries a number, because it is the only one that is about
 * the reader rather than about the shelf. A count on all three would mark the
 * rule instead of the exception and say nothing about any of them.
 *
 * It rides in the description rather than beside the chevron: NavRow announces
 * its label and its description, so a count drawn as a trailing mark would
 * exist for sighted readers only. A failed request falls back to the plain
 * line, and the saved screen reports that failure where somebody can retry it.
 */
function describeSavedList(count: number): string {
    if (count === 0) return 'Materiały odłożone na później';

    const noun = plural(count, 'materiał', 'materiały', 'materiałów');
    return `${count} ${noun} na później`;
}
