import { File } from 'expo-file-system';

import {
    downloadableFiles,
    fetchCatalogBundle,
    type CatalogManifest,
    type MediaLayer,
} from './api';
import { forgetCachedCatalog } from './catalog';
import {
    hasMediaFile,
    mediaFile,
    orphanMediaFiles,
    prepareDirectories,
    writeBundle,
    writeState,
} from './storage';

export type DownloadProgress = {
    /** Files already on disk, including ones a previous run left there. */
    completed: number;
    total: number;
    /** Bytes of media stored so far, for a progress line the user can read. */
    bytes: number;
};

export type DownloadHandle = {
    /**
     * Stops after the file in flight. Files already written stay: media are
     * fetched one by one precisely so an interrupted download keeps what it got
     * rather than starting over.
     */
    pause: () => void;
    isPaused: () => boolean;
};

export type DownloadOptions = {
    licenseCategory: string;
    layers: MediaLayer[];
    manifest: CatalogManifest;
    onProgress?: (progress: DownloadProgress) => void;
    handle?: DownloadHandle;
    now?: () => Date;
};

export function createDownloadHandle(): DownloadHandle {
    let paused = false;
    return {
        pause: () => {
            paused = true;
        },
        isPaused: () => paused,
    };
}

export type DownloadOutcome = 'completed' | 'paused';

/**
 * Download the text bundle, then the media for the chosen layers.
 *
 * The text goes down in one piece because it is a few megabytes and changes
 * twice a year; the media go file by file because they are hundreds of megabytes
 * and mostly unchanged between releases. Delta where it costs something.
 */
export async function downloadCatalog({
    licenseCategory,
    layers,
    manifest,
    onProgress,
    handle,
    now = () => new Date(),
}: DownloadOptions): Promise<DownloadOutcome> {
    prepareDirectories(licenseCategory);

    const bundle = await fetchCatalogBundle(licenseCategory);
    writeBundle(licenseCategory, bundle);

    // Anything the manifest no longer declares has been withdrawn. Removing it
    // here means a resumed download also cleans up, not only a fresh one.
    removeWithdrawnMedia(licenseCategory, manifest);

    const wanted = downloadableFiles(manifest, layers);
    let completed = 0;
    let bytes = 0;

    for (const question of wanted) {
        if (handle?.isPaused()) {
            writeDownloadState({ licenseCategory, layers, manifest, now });
            return 'paused';
        }

        if (hasMediaFile(licenseCategory, question.mediaUrl)) {
            completed += 1;
            bytes += question.mediaBytes;
            onProgress?.({ completed, total: wanted.length, bytes });
            continue;
        }

        try {
            await File.downloadFileAsync(
                question.mediaUrl,
                mediaFile(licenseCategory, question.mediaUrl),
            );
        } catch {
            // One unreachable file must not abandon the other two thousand. The
            // manifest is the record of what is missing, so the next run picks
            // this one up again.
            continue;
        }

        completed += 1;
        bytes += question.mediaBytes;
        onProgress?.({ completed, total: wanted.length, bytes });
    }

    writeDownloadState({ licenseCategory, layers, manifest, now });
    return 'completed';
}

function writeDownloadState({
    licenseCategory,
    layers,
    manifest,
    now,
}: {
    licenseCategory: string;
    layers: MediaLayer[];
    manifest: CatalogManifest;
    now: () => Date;
}): void {
    const stamp = now().toISOString();
    writeState(licenseCategory, {
        releaseVersion: manifest.release.version,
        downloadedAt: stamp,
        layers,
        accessExpiresAt: manifest.accessExpiresAt,
        highestSeenAt: stamp,
        // The exam blueprint and its clocks come down with the catalog, because
        // an exam drawn with no network still has to be the ministry's exam.
        exam: manifest.exam,
    });
    // What is on disk just changed, so a package read earlier is out of date.
    forgetCachedCatalog();
}

/** Delete local media the manifest stopped declaring. */
export function removeWithdrawnMedia(
    licenseCategory: string,
    manifest: CatalogManifest,
): number {
    const declared = manifest.questions
        .map((question) => question.mediaUrl)
        .filter((url) => url !== '');
    const orphans = orphanMediaFiles(licenseCategory, declared);
    orphans.forEach((file) => file.delete());
    return orphans.length;
}
