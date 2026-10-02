import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { RefreshCw, TriangleAlert, Wifi } from 'lucide-react-native';

import {
    Button,
    FormError,
    Group,
    ProgressBar,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchLicenseCategories,
    resolveLicenseCategory,
} from '@/features/theory/api';
import {
    Note,
    describeChanges,
    releaseHeadline,
} from '@/features/theory/offline/CatalogNote';
import { LayerRow } from '@/features/theory/offline/LayerRow';
import {
    describeOfflineAccess,
    evaluateOfflineAccess,
} from '@/features/theory/offline/access';
import { fetchCatalogManifest } from '@/features/theory/offline/api';
import { formatBytes } from '@/features/theory/offline/format';
import { useOfflineDownload } from '@/features/theory/offline/useOfflineDownload';
import { cn } from '@/lib/cn';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/** Three numbers decide everything: what is still to fetch, the room left, and the catalog size. */
export default function TheoryOfflineScreen() {
    const colors = useThemeColors();
    const params = useLocalSearchParams<{ licenseCategory?: string }>();

    const categoriesQuery = useQuery({
        queryKey: keys.theory.categories,
        queryFn: fetchLicenseCategories,
    });
    // The hub passes the category the learner is studying. Ignoring it meant
    // picking category A and downloading category B, silently.
    const code = resolveLicenseCategory(
        categoriesQuery.data ?? [],
        params.licenseCategory,
    );

    const manifestQuery = useQuery({
        queryKey: keys.theory.catalogManifest(code),
        queryFn: () => fetchCatalogManifest(code),
        enabled: Boolean(code),
    });
    useAuthErrorSignOut(manifestQuery.error);

    const manifest = manifestQuery.data;
    const {
        progress,
        failure,
        withdrawn,
        handle,
        stored,
        layers,
        toggle,
        start,
        remove,
        changes,
        required,
        doesNotFit,
        free,
        onDisk,
    } = useOfflineDownload(
        params.licenseCategory || DEFAULT_LICENSE_CATEGORY,
        code,
        manifest,
    );

    const access = stored ? evaluateOfflineAccess(stored) : null;
    // Named at the top only when something is wrong with it. In practice that
    // means `expired`: `applyManifest` has just recorded contact with the server,
    // so the other two verdicts survive at most one render.
    const accessProblem = access && access.state !== 'valid' ? access : null;
    // Red for the verdict that actually stops the learner; the other two are a
    // check the phone has not managed to make, which is a warning, not a loss.
    const accessTone =
        accessProblem?.state === 'expired'
            ? colors.destructive
            : colors.warning;

    // Three labels, because the button does three different things: it starts a
    // download, it finishes the one a pause left half-done, or it replaces the
    // catalog with a newer release.
    const actionLabel = !stored
        ? 'Pobierz na telefon'
        : stored.complete
          ? 'Zaktualizuj bazę'
          : 'Dokończ pobieranie';

    // Nothing is shown before the manifest answers: a size built from a failed
    // request would be a number nobody gave, in the most authoritative place on
    // the screen.
    const stats = manifest
        ? [
              {
                  label: 'Pytania w katalogu',
                  value: `${manifest.layers.text.questionCount}`,
              },
              { label: 'Do pobrania', value: formatBytes(required) },
              { label: 'Wolne miejsce', value: formatBytes(free) },
          ]
        : [];

    return (
        <Screen
            scroll
            // Neither edge needs guarding: the native header owns the top inset,
            // and the tab bar below owns the bottom one.
            edges={[]}
            className="pb-8"
            // The gesture people try first while waiting on a number to change,
            // and this screen is mostly numbers about a catalog on a server.
            onRefresh={manifestQuery.refetch}
        >
            {/* `teoria/_layout.tsx` hides every header, so this screen asks for its own, as
                `app/zgody.tsx` does; its peers there still render none. */}
            <Stack.Screen
                options={{ headerShown: true, title: 'Nauka bez internetu' }}
            />

            <ScreenHeader
                // A licence category is a letter that means something, which is
                // the only thing the plate is for. The hub carries the same one.
                plate={code}
                eyebrow="Teoria"
                title="Nauka bez internetu"
                stats={stats}
            />

            {/* The pitch for a feature nobody has used yet. Once the base is on
                the phone it is the download that has something to say, not the
                reason for having one. */}
            {stored ? null : (
                <View className="px-5 pt-5">
                    <Text className="text-dense text-muted-foreground">
                        Pobierz bazę pytań na telefon, żeby uczyć się w metrze,
                        w pociągu albo na wyczerpanym pakiecie danych.
                    </Text>
                </View>
            )}

            {/* Groups run edge to edge and pay for their own inset, so only the
                two states around them are padded here. */}
            <View
                className={cn(
                    (manifestQuery.isLoading || manifestQuery.isError) &&
                        'px-5 pt-5',
                )}
            >
                <QueryState
                    isLoading={manifestQuery.isLoading}
                    isError={manifestQuery.isError}
                    onRetry={manifestQuery.refetch}
                    errorText="Nie udało się sprawdzić bazy pytań."
                    skeleton="list"
                >
                    {manifest ? (
                        <>
                            {accessProblem || changes ? (
                                <View className="gap-3 px-5 pt-5">
                                    {/* Lapsed access keeps the download working,
                                        and this notice says what changed before
                                        hundreds of megabytes are spent. */}
                                    {accessProblem ? (
                                        <Note
                                            icon={TriangleAlert}
                                            color={accessTone}
                                            marker
                                        >
                                            {describeOfflineAccess(
                                                accessProblem,
                                            )}
                                        </Note>
                                    ) : null}

                                    {changes ? (
                                        <Note
                                            icon={RefreshCw}
                                            color={colors.primary}
                                            marker={!accessProblem}
                                            title={releaseHeadline(
                                                manifest.release,
                                            )}
                                        >
                                            {describeChanges(changes)}
                                        </Note>
                                    ) : null}
                                </View>
                            ) : null}

                            <Group title="Co pobrać">
                                <LayerRow
                                    title="Pytania i odpowiedzi"
                                    questionCount={
                                        manifest.layers.text.questionCount
                                    }
                                    bytes={manifest.layers.text.bytes}
                                    checked
                                    locked
                                />
                                <LayerRow
                                    title="Zdjęcia do pytań"
                                    questionCount={
                                        manifest.layers.images.questionCount
                                    }
                                    bytes={manifest.layers.images.bytes}
                                    checked={layers.includes('images')}
                                    onChange={(checked) =>
                                        toggle('images', checked)
                                    }
                                />
                                <LayerRow
                                    title="Filmy do pytań"
                                    questionCount={
                                        manifest.layers.videos.questionCount
                                    }
                                    bytes={manifest.layers.videos.bytes}
                                    checked={layers.includes('videos')}
                                    onChange={(checked) =>
                                        toggle('videos', checked)
                                    }
                                    last
                                />
                            </Group>

                            <View className="gap-3 px-5 pt-5">
                                {layers.includes('videos') && !doesNotFit ? (
                                    <Note
                                        icon={Wifi}
                                        color={colors['muted-foreground']}
                                    >
                                        Filmy to największa część pobrania. Zrób
                                        to przez Wi-Fi, żeby nie zużyć pakietu
                                        danych.
                                    </Note>
                                ) : null}

                                {doesNotFit ? (
                                    <Note
                                        icon={TriangleAlert}
                                        color={colors.destructive}
                                    >
                                        Na telefonie zabraknie miejsca. Odznacz
                                        filmy albo zwolnij miejsce i spróbuj
                                        ponownie.
                                    </Note>
                                ) : null}

                                {withdrawn > 0 ? (
                                    <Text className="text-dense text-muted-foreground">
                                        {`Ministerstwo wycofało ${withdrawn} ${plural(withdrawn, 'pytanie', 'pytania', 'pytań')}. Usunęliśmy je z pobranej bazy.`}
                                    </Text>
                                ) : null}

                                {stored && !stored.complete ? (
                                    <Text className="text-dense text-muted-foreground">
                                        Poprzednie pobieranie zostało przerwane,
                                        więc część zdjęć i filmów jeszcze nie
                                        zeszła. Dokończ je, żeby mieć komplet.
                                    </Text>
                                ) : null}

                                {failure ? (
                                    <FormError>{failure}</FormError>
                                ) : null}

                                {progress && handle ? (
                                    <View className="gap-2">
                                        {/* Files, not bytes: the loop reports
                                            a file at a time, so the bar
                                            never jumps backwards. */}
                                        <ProgressBar
                                            done={progress.completed}
                                            total={progress.total}
                                        />
                                        <Text className="text-dense">
                                            {`Pobrano ${progress.completed} z ${progress.total} plików (${formatBytes(progress.bytes)})`}
                                        </Text>
                                        <Button
                                            variant="secondary"
                                            onPress={() => handle.pause()}
                                        >
                                            Wstrzymaj
                                        </Button>
                                        <Text className="text-caption text-muted-foreground">
                                            Wstrzymane pobieranie zachowuje to,
                                            co już zeszło. Wznowienie nie
                                            zaczyna od zera.
                                        </Text>
                                    </View>
                                ) : (
                                    <Button
                                        onPress={start}
                                        disabled={doesNotFit}
                                    >
                                        {actionLabel}
                                    </Button>
                                )}
                            </View>

                            {stored && access ? (
                                <>
                                    <Group title="Na telefonie">
                                        <Row
                                            label="Wersja katalogu"
                                            value={stored.releaseVersion}
                                        />
                                        <Row
                                            label="Pobrana"
                                            value={formatDate(
                                                toWarsawISODate(
                                                    new Date(
                                                        stored.downloadedAt,
                                                    ),
                                                ),
                                            )}
                                            last
                                        />
                                    </Group>

                                    <View className="gap-3 px-5 pt-5">
                                        {access.state === 'valid' ? (
                                            <Text className="text-dense text-muted-foreground">
                                                {describeOfflineAccess(access)}
                                            </Text>
                                        ) : null}
                                        <Button
                                            variant="secondary"
                                            onPress={remove}
                                        >
                                            {`Usuń pobraną bazę (${formatBytes(onDisk)})`}
                                        </Button>
                                    </View>
                                </>
                            ) : null}
                        </>
                    ) : null}
                </QueryState>
            </View>
        </Screen>
    );
}
