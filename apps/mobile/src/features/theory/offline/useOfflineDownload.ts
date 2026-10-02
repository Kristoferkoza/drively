import { useCallback, useEffect, useMemo, useState } from 'react';

import { type CatalogManifest, type MediaLayer } from './api';
import { countCatalogChanges, forgetCachedCatalog } from './catalog';
import {
    createDownloadHandle,
    downloadCatalog,
    missingBytesFor,
    type DownloadProgress,
} from './download';
import {
    availableDiskSpace,
    deleteDownload,
    downloadedBytes,
    readBundle,
    readState,
} from './storage';
import { applyManifest } from './sync';

/** Films are the largest part of the package, so they are opt-in. Only for a phone holding nothing. */
const DEFAULT_LAYERS: MediaLayer[] = ['images'];

/** The package on this phone and the download in progress; every disk read lives here. */
export function useOfflineDownload(
    initialCategory: string,
    code: string,
    manifest: CatalogManifest | undefined,
) {
    const [progress, setProgress] = useState<DownloadProgress | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [withdrawn, setWithdrawn] = useState(0);
    const [handle, setHandle] = useState<ReturnType<
        typeof createDownloadHandle
    > | null>(null);
    const [stored, setStored] = useState(() => readState(initialCategory));
    // Null does not mean nothing chosen: it defers to the download already on
    // disk, so a pause with films ticked reopens with films ticked. Seeding
    // `['images']` is what made finishing a download quietly drop the films.
    const [chosen, setChosen] = useState<MediaLayer[] | null>(null);
    // Both are native filesystem reads: walking a directory of two thousand
    // files on every render would stall the screen each time a box is ticked.
    const [onDisk, setOnDisk] = useState(0);
    const [free, setFree] = useState(() => availableDiskSpace());

    // Synchronising with the filesystem, which is what an effect is for: the
    // manifest is written to disk before the sizes are read back. The disabled
    // rule warns about state derived from props; this state is a disk reading.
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
    // the learner gives one of their own: an effect copying it into a second piece
    // of state would undo a tick made between two refreshes.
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

    return {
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
    };
}
