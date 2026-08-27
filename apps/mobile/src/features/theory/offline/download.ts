import { File } from 'expo-file-system';

import {
    downloadableFiles,
    fetchCatalogBundle,
    type CatalogManifest,
    type MediaLayer,
} from './api';
import { forgetCachedCatalog } from './catalog';
import {
    downloadedMediaNames,
    mediaFile,
    mediaFileName,
    orphanMediaFiles,
    prepareDirectories,
    readBundle,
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
    // Recorded before a single media file moves, because from here the phone
    // genuinely holds this release's text. Waiting until the end meant a
    // download the system killed left the new questions on disk under the old
    // version, and the update notice then compared the new package against the
    // new manifest and reported that the update would change nothing.
    writeDownloadState({
        licenseCategory,
        layers,
        manifest,
        now,
        complete: false,
    });

    // Anything the manifest no longer declares has been withdrawn. Removing it
    // here means a resumed download also cleans up, not only a fresh one.
    removeWithdrawnMedia(licenseCategory, manifest);

    const wanted = downloadableFiles(manifest, layers);
    // One directory listing instead of a filesystem call per question: on a
    // resumed download that was two thousand synchronous calls before the first
    // byte moved, and the screen sat frozen through all of them.
    let present = downloadedMediaNames(licenseCategory);
    let completed = 0;
    let bytes = 0;

    for (const question of wanted) {
        if (handle?.isPaused()) {
            writeDownloadState({
                licenseCategory,
                layers,
                manifest,
                now,
                complete: false,
            });
            return 'paused';
        }

        if (present.has(mediaFileName(question.mediaUrl))) {
            completed += 1;
            bytes += question.mediaBytes;
            onProgress?.({ completed, total: wanted.length, bytes });
            continue;
        }

        const target = mediaFile(licenseCategory, question.mediaUrl);
        try {
            await File.downloadFileAsync(question.mediaUrl, target);
            // A connection cut mid-file leaves a partial one, and a partial file
            // looks downloaded to every later run: the question would render a
            // broken picture forever. The manifest says how big it should be.
            if ((target.size ?? 0) !== question.mediaBytes) {
                throw new Error('Downloaded file is not the declared size.');
            }
        } catch {
            // One unreachable file must not abandon the other two thousand. The
            // manifest is the record of what is missing, so the next run picks
            // this one up again.
            if (target.exists) {
                target.delete();
            }
            continue;
        }

        present = present.add(mediaFileName(question.mediaUrl));
        completed += 1;
        bytes += question.mediaBytes;
        onProgress?.({ completed, total: wanted.length, bytes });
    }

    writeDownloadState({
        licenseCategory,
        layers,
        manifest,
        now,
        complete: true,
    });
    return 'completed';
}

function writeDownloadState({
    licenseCategory,
    layers,
    manifest,
    now,
    complete,
}: {
    licenseCategory: string;
    layers: MediaLayer[];
    manifest: CatalogManifest;
    now: () => Date;
    complete: boolean;
}): void {
    const stamp = now().toISOString();
    writeState(licenseCategory, {
        releaseVersion: manifest.release.version,
        downloadedAt: stamp,
        lastContactAt: stamp,
        layers,
        // A paused download has the new text but not all of its media. Saying so
        // is what stops the screen from reporting a half-finished update as the
        // catalog this phone holds.
        complete,
        accessExpiresAt: manifest.accessExpiresAt,
        highestSeenAt: stamp,
        // The exam blueprint and its clocks come down with the catalog, because
        // an exam drawn with no network still has to be the ministry's exam.
        exam: manifest.exam,
    });
    // What is on disk just changed, so a package read earlier is out of date.
    forgetCachedCatalog();
}

/**
 * Bytes this download still has to fetch, counting only what is not on disk.
 *
 * The question a free-space check has to answer is "will this fit", and for an
 * update almost every file is already here. Comparing the whole package against
 * free space refused updates on exactly the phones that most needed them.
 */
export function missingBytesFor(
    licenseCategory: string,
    manifest: CatalogManifest,
    layers: MediaLayer[],
): number {
    const present = downloadedMediaNames(licenseCategory);
    const media = downloadableFiles(manifest, layers)
        .filter((question) => !present.has(mediaFileName(question.mediaUrl)))
        .reduce((total, question) => total + question.mediaBytes, 0);
    // The text is fetched and replaced whole every time, so it always counts.
    return manifest.layers.text.bytes + media;
}

/**
 * Drop questions the manifest no longer declares from the downloaded package.
 *
 * The manifest is a declaration of the complete catalog, so a question missing
 * from it has been withdrawn and must stop being asked. Deleting its media file
 * is not enough: a text-only question has no file to delete, and it would go on
 * being drawn into exams from questions the ministry no longer asks. Rewriting
 * the package here is what makes that happen at the first contact with the
 * network, without waiting for anyone to download hundreds of megabytes again.
 *
 * Returns how many questions were dropped.
 */
export function removeWithdrawnQuestions(
    licenseCategory: string,
    manifest: CatalogManifest,
): number {
    const bundle = readBundle(licenseCategory);
    if (!bundle) {
        return 0;
    }

    const declared = new Set(manifest.questions.map((question) => question.id));
    const kept = bundle.questions.filter((question) =>
        declared.has(question.id),
    );
    const dropped = bundle.questions.length - kept.length;
    if (dropped === 0) {
        return 0;
    }

    writeBundle(licenseCategory, { ...bundle, questions: kept });
    forgetCachedCatalog();
    return dropped;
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
    if (orphans.length > 0) {
        // A cached package still points at these files. Without this a question
        // kept its address to a file that is no longer there.
        forgetCachedCatalog();
    }
    orphans.forEach((file) => file.delete());
    return orphans.length;
}
