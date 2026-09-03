import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { Pressable, View, type TextStyle } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    Check,
    Lock,
    RefreshCw,
    TriangleAlert,
    Wifi,
    type LucideIcon,
} from 'lucide-react-native';

import {
    Button,
    Card,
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
    describeOfflineAccess,
    evaluateOfflineAccess,
} from '@/features/theory/offline/access';
import {
    fetchCatalogManifest,
    type CatalogManifest,
    type MediaLayer,
} from '@/features/theory/offline/api';
import {
    countCatalogChanges,
    forgetCachedCatalog,
    type CatalogChanges,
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
import { cn } from '@/lib/cn';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// Sizes and counts are scanned down a column rather than read (DESIGN.md §5
// point 4). React Native takes this as a style, never as a class.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * What a first download offers to take: the questions and their pictures.
 *
 * Films are the largest part of the package, so they are opt-in
 * (docs/features/theory.md). This is only the starting point for a phone that
 * holds nothing yet; one that already holds a download answers with the layers
 * that download was started with.
 */
const DEFAULT_LAYERS: MediaLayer[] = ['images'];

/**
 * Getting the question catalog onto the phone, and saying what that costs.
 *
 * Three numbers decide everything here: what this download still has to fetch,
 * how much room the phone has, and how big the catalog is. They sit on the
 * plate, because they are what somebody opens this screen to compare. Below it
 * the screen is one list of what to take, one button, and what the phone
 * already holds.
 */
export default function TheoryOfflineScreen() {
    const colors = useThemeColors();
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const [progress, setProgress] = useState<DownloadProgress | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [withdrawn, setWithdrawn] = useState(0);
    const [handle, setHandle] = useState<ReturnType<
        typeof createDownloadHandle
    > | null>(null);
    const [stored, setStored] = useState(() =>
        readState(params.licenseCategory || DEFAULT_LICENSE_CATEGORY),
    );
    // What the learner ticked on this visit, or null while they have not
    // touched a box. Null does not mean "nothing chosen": it defers to the
    // download already on disk, so a pause with films ticked reopens with films
    // still ticked and the button offers to finish that download. Seeding a
    // plain `['images']` instead is what made "Dokończ pobieranie" quietly drop
    // the films and then report the package as complete without them.
    const [chosen, setChosen] = useState<MediaLayer[] | null>(null);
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

    // Derived rather than seeded into state, so the disk stays the answer until
    // the learner gives one of their own: the state above is re-read whenever a
    // manifest arrives, and an effect copying it into a second piece of state
    // would undo a tick made between two refreshes.
    const layers = useMemo(
        () => chosen ?? stored?.layers ?? DEFAULT_LAYERS,
        [chosen, stored],
    );

    const toggle = useCallback(
        (layer: MediaLayer, checked: boolean) => {
            setChosen((current) => {
                const base = current ?? layers;
                return checked
                    ? [...base, layer]
                    : base.filter((entry) => entry !== layer);
            });
        },
        [layers],
    );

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
        // The sentence about withdrawn questions is about a package that no
        // longer exists. Leaving the count in state kept it ready to reappear
        // under the next download, which never withdrew anything.
        setWithdrawn(0);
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

    const access = stored ? evaluateOfflineAccess(stored) : null;
    // Named at the top only when there is something wrong with it; the valid
    // case says the same thing in one line under the download it describes.
    // In practice that means `expired`: `applyManifest` has just recorded
    // contact with the server, which restarts the no-contact clock and the
    // guard against a moved device clock, so the other two verdicts survive at
    // most the render before that effect runs.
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

    // The three figures worth reading before any scrolling, and all three come
    // from the manifest or from the disk. Nothing is shown before the manifest
    // answers: a size built from a request that failed would be a number nobody
    // gave, in the most authoritative place on the screen.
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
            // Neither edge needs guarding: the native header below owns the
            // top inset, and this route is still nested inside the Teoria
            // tab, so the bottom tab bar is on screen and already owns the
            // bottom one.
            edges={[]}
            className="pb-8"
            // The gesture people try first while waiting on a number to change,
            // and this screen is mostly numbers about a catalog on a server.
            onRefresh={manifestQuery.refetch}
        >
            {/* `teoria/_layout.tsx` hides the header for every screen in the
                stack, so a pushed screen arrives with no title and no back
                arrow. This one asks for its own, the way `app/zgody.tsx` does.
                Its peers here (historia, egzamin, kategorie) set a title and
                still render no header at all: a pre-existing gap in that
                layout, not something this screen can fix on their behalf. */}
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
                                    {/* Lapsed access does not hide the release
                                        the ministry published: the download
                                        button still works here, and spending
                                        hundreds of megabytes without being told
                                        what changed is the trade this notice
                                        exists to prevent. */}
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
                                    <Text
                                        accessibilityRole="alert"
                                        className="text-dense text-destructive"
                                    >
                                        {failure}
                                    </Text>
                                ) : null}

                                {progress && handle ? (
                                    <View className="gap-2">
                                        {/* Files, not bytes: the loop reports a
                                            file at a time, and a bar that
                                            counts what it actually moves is the
                                            one that never jumps backwards. */}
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

/**
 * One downloadable layer: what it costs and what it buys.
 *
 * Both numbers come from the manifest rather than the app, because hard-coded
 * sizes start lying the first time the ministry republishes the catalog, and a
 * number that lies is worse than no number.
 *
 * The text layer is locked on: without the questions there is nothing to study.
 * The box is the shared `Checkbox` primitive's box, to the pixel, because two
 * checkboxes in one app that do not look alike is a bug the reader has to solve
 * before ticking either; the primitive itself cannot serve here, having neither
 * a locked state nor a trailing value.
 */
function LayerRow({
    title,
    questionCount,
    bytes,
    checked,
    locked = false,
    last = false,
    onChange,
}: {
    title: string;
    questionCount: number;
    bytes: number;
    checked: boolean;
    locked?: boolean;
    last?: boolean;
    onChange?: (checked: boolean) => void;
}) {
    const colors = useThemeColors();
    const questions = `${questionCount} ${plural(questionCount, 'pytanie', 'pytania', 'pytań')}`;

    return (
        <Pressable
            onPress={locked ? undefined : () => onChange?.(!checked)}
            disabled={locked}
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled: locked }}
            accessibilityLabel={`${title}, ${questions}, ${formatBytes(bytes)}`}
            className={cn(
                // 44 px is the floor for a touch target on this project; px-5
                // puts the box on the same vertical line as every other row.
                'min-h-[44px] flex-row items-center gap-3 px-5 py-3',
                !locked && 'active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <View
                className={cn(
                    'size-6 items-center justify-center rounded-md border-2',
                    checked ? 'border-primary bg-primary' : 'border-border',
                )}
            >
                {locked ? (
                    <Lock
                        size={14}
                        color={colors['primary-foreground']}
                        aria-hidden
                    />
                ) : checked ? (
                    <Check
                        size={16}
                        strokeWidth={3}
                        color={colors['primary-foreground']}
                        aria-hidden
                    />
                ) : null}
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{title}</Text>
                <Text className="text-dense text-muted-foreground">
                    {questions}
                </Text>
            </View>
            <Text className="text-dense text-muted-foreground" style={TABULAR}>
                {formatBytes(bytes)}
            </Text>
        </Pressable>
    );
}

/**
 * A short thing the screen has to say before the button is pressed.
 *
 * The glyph stands on its own, without a tinted disc behind it (DESIGN.md §5),
 * and it never carries the message alone: colour marks the tone, the sentence
 * states it.
 */
function Note({
    icon: Icon,
    color,
    marker = false,
    title,
    children,
}: {
    icon: LucideIcon;
    color: string;
    /** One card per screen carries it, the one that has to be acted on first. */
    marker?: boolean;
    /** A headline worth reading on its own; the body then explains it. */
    title?: string;
    children: ReactNode;
}) {
    return (
        <Card
            weight="quiet"
            marker={marker}
            className="flex-row items-start gap-3"
        >
            <View className="mt-0.5">
                <Icon size={18} color={color} aria-hidden />
            </View>
            <View className="flex-1 gap-0.5">
                {title ? (
                    <Text weight="bold" className="text-dense">
                        {title}
                    </Text>
                ) : null}
                <Text
                    className={cn(
                        'text-dense',
                        title && 'text-muted-foreground',
                    )}
                >
                    {children}
                </Text>
            </View>
        </Card>
    );
}

/** Which catalog the ministry publishes now, and from when. */
function releaseHeadline(release: CatalogManifest['release']): string {
    const published = release.publishedAt
        ? ` z ${formatDate(toWarsawISODate(new Date(release.publishedAt)))}`
        : '';
    return `Jest nowsze wydanie katalogu: ${release.version}${published}`;
}

/**
 * What the learner actually gains, because a version number alone asks somebody
 * to spend hundreds of megabytes on faith.
 */
function describeChanges(changes: CatalogChanges): string {
    if (changes.total === 0) {
        return 'Zmienił się tylko numer wydania, treść pytań jest ta sama. Aktualizacja niczego nie doda do nauki.';
    }

    const parts: string[] = [];
    if (changes.added > 0) parts.push(`nowe: ${changes.added}`);
    if (changes.edited > 0) parts.push(`zmienione: ${changes.edited}`);
    if (changes.removed > 0) parts.push(`wycofane: ${changes.removed}`);
    const noun = plural(changes.total, 'pytanie', 'pytania', 'pytań');
    return `Różnica wobec pobranej bazy: ${changes.total} ${noun} (${parts.join(', ')}).`;
}
