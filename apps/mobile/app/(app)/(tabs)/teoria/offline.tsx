import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { HardDrive, TriangleAlert, Wifi } from 'lucide-react-native';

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
import { LayerRow } from '@/features/theory/offline/LayerRow';
import {
    evaluateOfflineAccess,
    isSweepable,
    recordContact,
} from '@/features/theory/offline/access';
import {
    fetchCatalogManifest,
    totalBytesFor,
    type MediaLayer,
} from '@/features/theory/offline/api';
import {
    createDownloadHandle,
    downloadCatalog,
    removeWithdrawnMedia,
    type DownloadProgress,
} from '@/features/theory/offline/download';
import { formatBytes } from '@/features/theory/offline/format';
import type { OfflineState } from '@/features/theory/offline/storage';
import {
    availableDiskSpace,
    deleteDownload,
    downloadedBytes,
    readState,
    writeState,
} from '@/features/theory/offline/storage';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

export default function TheoryOfflineScreen() {
    const colors = useThemeColors();
    const [layers, setLayers] = useState<MediaLayer[]>(['images']);
    const [progress, setProgress] = useState<DownloadProgress | null>(null);
    const [handle, setHandle] = useState<ReturnType<
        typeof createDownloadHandle
    > | null>(null);
    const [stored, setStored] = useState(() =>
        readState(DEFAULT_LICENSE_CATEGORY),
    );
    // Both are native filesystem reads: walking a directory of two thousand
    // files on every render would stall the screen each time a box is ticked.
    const [onDisk, setOnDisk] = useState(0);
    const [free, setFree] = useState(() => availableDiskSpace());

    const categoriesQuery = useQuery({
        queryKey: ['theory', 'categories'],
        queryFn: fetchLicenseCategories,
    });
    const code = resolveLicenseCategory(
        categoriesQuery.data ?? [],
        DEFAULT_LICENSE_CATEGORY,
    );

    const manifestQuery = useQuery({
        queryKey: ['theory', 'catalog', 'manifest', code],
        queryFn: () => fetchCatalogManifest(code),
        enabled: Boolean(code),
    });
    useAuthErrorSignOut(manifestQuery.error);

    const manifest = manifestQuery.data;

    useEffect(() => {
        if (!manifest) {
            return;
        }
        const current = readState(code);
        if (!current) {
            return;
        }
        if (isSweepable(current)) {
            // Unusable for long enough that keeping hundreds of megabytes is
            // just occupying the phone.
            deleteDownload(code);
            setStored(null);
            return;
        }
        // A withdrawn question goes at the first contact with the network, ahead
        // of any decision about downloading the rest: the manifest is tens of
        // kilobytes and the media are hundreds of megabytes.
        removeWithdrawnMedia(code, manifest);
        // Contact with the server is the only moment the expiry can be trusted,
        // and it is also what moves the guard against a clock turned back.
        const refreshed = recordContact(current, manifest.accessExpiresAt);
        writeState(code, refreshed);
        setStored(refreshed);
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
        setProgress({ completed: 0, total: 0, bytes: 0 });
        try {
            await downloadCatalog({
                licenseCategory: code,
                layers,
                manifest,
                handle: active,
                onProgress: setProgress,
            });
        } finally {
            setHandle(null);
            setStored(readState(code));
            setOnDisk(downloadedBytes(code));
            setFree(availableDiskSpace());
        }
    }, [code, layers, manifest]);

    const remove = useCallback(() => {
        deleteDownload(code);
        setStored(null);
        setProgress(null);
        setOnDisk(0);
        setFree(availableDiskSpace());
    }, [code]);

    const required = manifest ? totalBytesFor(manifest, layers) : 0;
    const doesNotFit = required > free;

    return (
        <Screen scroll>
            <View className="gap-4">
                <View className="gap-1">
                    <Heading>Nauka bez internetu</Heading>
                    <Text className="text-sm text-muted-foreground">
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
                                    <Text className="text-sm text-muted-foreground">
                                        Do pobrania
                                    </Text>
                                    <Text weight="bold">
                                        {formatBytes(required)}
                                    </Text>
                                </View>
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-sm text-muted-foreground">
                                        Wolne miejsce
                                    </Text>
                                    <Text className="text-sm">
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
                                    <Text className="flex-1 text-sm">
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
                                    <Text className="flex-1 text-sm">
                                        Na telefonie zabraknie miejsca. Odznacz
                                        filmy albo zwolnij miejsce i spróbuj
                                        ponownie.
                                    </Text>
                                </View>
                            ) : null}

                            {progress && handle ? (
                                <View className="gap-2">
                                    <View className="flex-row items-center gap-2">
                                        <ActivityIndicator
                                            color={colors.primary}
                                        />
                                        <Text className="flex-1 text-sm">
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
                                    <Text className="text-xs text-muted-foreground">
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
                                <Card className="gap-3">
                                    <View className="flex-row items-center gap-2">
                                        <HardDrive
                                            size={18}
                                            color={colors['muted-foreground']}
                                        />
                                        <Text className="flex-1 text-sm">
                                            Wersja katalogu{' '}
                                            {stored.releaseVersion}, zajmuje{' '}
                                            {formatBytes(onDisk)}
                                        </Text>
                                    </View>
                                    <Button
                                        variant="secondary"
                                        onPress={remove}
                                    >
                                        Usuń pobraną bazę
                                    </Button>
                                </Card>
                            ) : null}
                        </View>
                    ) : null}
                </QueryState>
            </View>
        </Screen>
    );
}

function describeAccess(state: OfflineState): string {
    const access = evaluateOfflineAccess(state);
    switch (access.state) {
        case 'valid':
            return access.expiresAt
                ? `Nauka bez internetu działa do ${formatDate(access.expiresAt)}`
                : 'Nauka bez internetu działa bezterminowo';
        case 'expired':
            return 'Dostęp wygasł. Odnów subskrypcję, żeby uczyć się dalej. Pobrane pliki zostają.';
        case 'stale':
            return 'Telefon od dawna nie łączył się z serwerem. Połącz się, żeby sprawdzić aktualność bazy.';
        case 'clock-rolled-back':
            return 'Zegar telefonu został cofnięty. Połącz się z internetem, żeby potwierdzić dostęp.';
    }
}

function formatDate(date: Date): string {
    return date.toLocaleDateString('pl-PL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}
