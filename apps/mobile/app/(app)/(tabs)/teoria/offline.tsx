import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { TriangleAlert, Wifi } from 'lucide-react-native';

import {
    Button,
    Card,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchLicenseCategories,
    resolveLicenseCategory,
} from '@/features/theory/api';
import { CatalogUpdateNotice } from '@/features/theory/offline/CatalogUpdateNotice';
import { LayerRow } from '@/features/theory/offline/LayerRow';
import { OfflineStatusCard } from '@/features/theory/offline/OfflineStatusCard';
import { evaluateOfflineAccess } from '@/features/theory/offline/access';
import {
    fetchCatalogManifest,
    type MediaLayer,
} from '@/features/theory/offline/api';
import {
    countCatalogChanges,
    forgetCachedCatalog,
} from '@/features/theory/offline/catalog';
import {
    createDownloadHandle,
    downloadCatalog,
    missingBytesFor,
    type DownloadProgress,
} from '@/features/theory/offline/download';
import { formatBytes } from '@/features/theory/offline/format';
import {
    availableDiskSpace,
    deleteDownload,
    downloadedBytes,
    readBundle,
    readState,
} from '@/features/theory/offline/storage';
import { applyManifest } from '@/features/theory/offline/sync';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

export default function TheoryOfflineScreen() {
    const colors = useThemeColors();
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const [layers, setLayers] = useState<MediaLayer[]>(['images']);
    const [progress, setProgress] = useState<DownloadProgress | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [withdrawn, setWithdrawn] = useState(0);
    const [handle, setHandle] = useState<ReturnType<
        typeof createDownloadHandle
    > | null>(null);
    const [stored, setStored] = useState(() =>
        readState(params.licenseCategory || DEFAULT_LICENSE_CATEGORY),
    );
    // Both are native filesystem reads: walking a directory of two thousand
    // files on every render would stall the screen each time a box is ticked.
    const [onDisk, setOnDisk] = useState(0);
    const [free, setFree] = useState(() => availableDiskSpace());

    const categoriesQuery = useQuery({
        queryKey: ['theory', 'categories'],
        queryFn: fetchLicenseCategories,
    });
    // The hub passes the category the learner is studying. Ignoring it meant
    // picking category A and downloading category B, silently.
    const code = resolveLicenseCategory(
        categoriesQuery.data ?? [],
        params.licenseCategory,
    );

    const manifestQuery = useQuery({
        queryKey: ['theory', 'catalog', 'manifest', code],
        queryFn: () => fetchCatalogManifest(code),
        enabled: Boolean(code),
    });
    useAuthErrorSignOut(manifestQuery.error);

    const manifest = manifestQuery.data;

    // Synchronising with the filesystem, which is what an effect is for: the
    // manifest has to be written to disk before the sizes below can be read
    // back, and neither can happen during render. The rule this disables warns
    // about state derived from props, which could be computed instead; this
    // state is a reading of the disk, and there is nothing to derive it from.
    // The same three readings run after a download and after a delete, where
    // they are plain event handlers and need no exception.
    useEffect(() => {
        if (!manifest) {
            return;
        }
        const synced = applyManifest(code, manifest);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setStored(synced.state);
        setWithdrawn(synced.withdrawn);
        setOnDisk(downloadedBytes(code));
        setFree(availableDiskSpace());
    }, [code, manifest]);

    const toggle = useCallback((layer: MediaLayer, checked: boolean) => {
        setLayers((current) =>
            checked
                ? [...current, layer]
                : current.filter((entry) => entry !== layer),
        );
    }, []);

    const start = useCallback(async () => {
        if (!manifest) {
            return;
        }
        const active = createDownloadHandle();
        setHandle(active);
        setFailure(null);
        setProgress({ completed: 0, total: 0, bytes: 0 });
        try {
            await downloadCatalog({
                licenseCategory: code,
                layers,
                manifest,
                handle: active,
                onProgress: setProgress,
            });
        } catch {
            // The text bundle is the one request that can fail outright. Without
            // this the promise rejected out of a press handler and the screen
            // simply stopped, with nothing said to the person waiting.
            setFailure(
                'Nie udało się pobrać bazy pytań. Sprawdź połączenie i spróbuj ponownie.',
            );
        } finally {
            setHandle(null);
            setStored(readState(code));
            setOnDisk(downloadedBytes(code));
            setFree(availableDiskSpace());
        }
    }, [code, layers, manifest]);

    const remove = useCallback(() => {
        deleteDownload(code);
        forgetCachedCatalog();
        setStored(null);
        setProgress(null);
        setOnDisk(0);
        setFree(availableDiskSpace());
    }, [code]);

    // Only worth reading the package (a megabyte-scale parse) when the release
    // moved. A version number alone tells the learner nothing about whether an
    // update is worth hundreds of megabytes; the count of changed questions does.
    const changes = useMemo(() => {
        if (!manifest || !stored) return null;
        if (manifest.release.version === stored.releaseVersion) return null;
        const bundle = readBundle(code);
        return bundle ? countCatalogChanges(bundle, manifest) : null;
    }, [manifest, stored, code]);

    // What this download still has to fetch, not what the whole catalog weighs.
    // Measuring the full package meant an update of a few megabytes was refused
    // on a phone that already held five hundred of them.
    const required = useMemo(
        () => (manifest ? missingBytesFor(code, manifest, layers) : 0),
        [code, manifest, layers],
    );
    const doesNotFit = required > free;

    return (
        <Screen scroll>
            <View className="gap-4">
                <View className="gap-1">
                    <Heading>Nauka bez internetu</Heading>
                    <Text className="text-dense text-muted-foreground">
                        Pobierz bazę pytań na telefon, żeby uczyć się w metrze,
                        w pociągu albo na wyczerpanym pakiecie danych.
                    </Text>
                </View>

                <QueryState
                    isLoading={manifestQuery.isLoading}
                    isError={manifestQuery.isError}
                    onRetry={manifestQuery.refetch}
                    errorText="Nie udało się sprawdzić bazy pytań."
                    skeleton="list"
                >
                    {manifest ? (
                        <View className="gap-4">
                            {changes ? (
                                <CatalogUpdateNotice
                                    version={manifest.release.version}
                                    publishedAt={manifest.release.publishedAt}
                                    changes={changes}
                                />
                            ) : null}

                            <View className="gap-2">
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
                                />
                            </View>

                            <Card className="gap-2">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-dense text-muted-foreground">
                                        Do pobrania
                                    </Text>
                                    <Text weight="bold">
                                        {formatBytes(required)}
                                    </Text>
                                </View>
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-dense text-muted-foreground">
                                        Wolne miejsce
                                    </Text>
                                    <Text className="text-dense">
                                        {formatBytes(free)}
                                    </Text>
                                </View>
                            </Card>

                            {layers.includes('videos') && !doesNotFit ? (
                                <View className="flex-row items-start gap-2 rounded-lg border border-border bg-muted p-3">
                                    <Wifi
                                        size={18}
                                        color={colors['muted-foreground']}
                                    />
                                    <Text className="flex-1 text-dense">
                                        Filmy to największa część pobrania. Zrób
                                        to przez Wi-Fi, żeby nie zużyć pakietu
                                        danych.
                                    </Text>
                                </View>
                            ) : null}

                            {doesNotFit ? (
                                <View className="flex-row items-start gap-2 rounded-lg border border-border bg-muted p-3">
                                    <TriangleAlert
                                        size={18}
                                        color={colors.destructive}
                                    />
                                    <Text className="flex-1 text-dense">
                                        Na telefonie zabraknie miejsca. Odznacz
                                        filmy albo zwolnij miejsce i spróbuj
                                        ponownie.
                                    </Text>
                                </View>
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
                                <Text className="text-dense text-destructive">
                                    {failure}
                                </Text>
                            ) : null}

                            {progress && handle ? (
                                <View className="gap-2">
                                    <View className="flex-row items-center gap-2">
                                        <ActivityIndicator
                                            color={colors.primary}
                                        />
                                        <Text className="flex-1 text-dense">
                                            Pobrano {progress.completed} z{' '}
                                            {progress.total} plików (
                                            {formatBytes(progress.bytes)})
                                        </Text>
                                    </View>
                                    <Button
                                        variant="secondary"
                                        onPress={() => handle.pause()}
                                    >
                                        Wstrzymaj
                                    </Button>
                                    <Text className="text-caption text-muted-foreground">
                                        Wstrzymane pobieranie zachowuje to, co
                                        już zeszło. Wznowienie nie zaczyna od
                                        zera.
                                    </Text>
                                </View>
                            ) : (
                                <Button onPress={start} disabled={doesNotFit}>
                                    {stored
                                        ? 'Zaktualizuj bazę'
                                        : 'Pobierz na telefon'}
                                </Button>
                            )}

                            {stored ? (
                                <OfflineStatusCard
                                    state={stored}
                                    access={evaluateOfflineAccess(stored)}
                                    onDisk={onDisk}
                                >
                                    <Button
                                        variant="secondary"
                                        onPress={remove}
                                    >
                                        {`Usuń pobraną bazę (${formatBytes(onDisk)})`}
                                    </Button>
                                </OfflineStatusCard>
                            ) : null}
                        </View>
                    ) : null}
                </QueryState>
            </View>
        </Screen>
    );
}
