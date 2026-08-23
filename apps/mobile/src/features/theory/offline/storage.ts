import { Directory, File, Paths } from 'expo-file-system';

import type { CatalogBundle, MediaLayer } from './api';

// One directory per license category, because each category is its own catalog:
// its own questions, its own release sizes, and the user can delete one without
// touching the other.
const ROOT_DIRECTORY = 'theory-offline';
const BUNDLE_FILE = 'bundle.json';
const STATE_FILE = 'state.json';
const MEDIA_DIRECTORY = 'media';

/**
 * What the device holds, and until when it may use it.
 *
 * `accessExpiresAt` is copied out of the manifest so the expiry survives with
 * the download: offline is exactly when the server cannot be asked. `highestSeenAt`
 * is the guard against a clock turned back, and it is one number rather than a
 * signing scheme on purpose, because what it protects is a practice exam.
 */
export type OfflineState = {
    releaseVersion: string;
    downloadedAt: string;
    layers: MediaLayer[];
    accessExpiresAt: string | null;
    highestSeenAt: string;
};

function categoryDirectory(licenseCategory: string): Directory {
    return new Directory(Paths.document, ROOT_DIRECTORY, licenseCategory);
}

function mediaDirectory(licenseCategory: string): Directory {
    return new Directory(categoryDirectory(licenseCategory), MEDIA_DIRECTORY);
}

function ensureDirectory(directory: Directory): void {
    if (!directory.exists) {
        directory.create({ intermediates: true });
    }
}

/** Local name for a media file, taken from its URL so a rebuilt variant is a new file. */
export function mediaFileName(mediaUrl: string): string {
    const withoutQuery = mediaUrl.split('?')[0] ?? mediaUrl;
    const name = withoutQuery.split('/').pop() ?? '';
    return decodeURIComponent(name);
}

export function mediaFile(licenseCategory: string, mediaUrl: string): File {
    return new File(mediaDirectory(licenseCategory), mediaFileName(mediaUrl));
}

export function hasMediaFile(
    licenseCategory: string,
    mediaUrl: string,
): boolean {
    return mediaFile(licenseCategory, mediaUrl).exists;
}

export function prepareDirectories(licenseCategory: string): void {
    ensureDirectory(categoryDirectory(licenseCategory));
    ensureDirectory(mediaDirectory(licenseCategory));
}

export function writeBundle(
    licenseCategory: string,
    bundle: CatalogBundle,
): void {
    prepareDirectories(licenseCategory);
    const file = new File(categoryDirectory(licenseCategory), BUNDLE_FILE);
    file.write(JSON.stringify(bundle));
}

export function writeState(licenseCategory: string, state: OfflineState): void {
    prepareDirectories(licenseCategory);
    const file = new File(categoryDirectory(licenseCategory), STATE_FILE);
    file.write(JSON.stringify(state));
}

export function readState(licenseCategory: string): OfflineState | null {
    const file = new File(categoryDirectory(licenseCategory), STATE_FILE);
    if (!file.exists) {
        return null;
    }
    try {
        return JSON.parse(file.textSync()) as OfflineState;
    } catch {
        return null;
    }
}

/** Delete everything downloaded for one category, and report the bytes freed. */
export function deleteDownload(licenseCategory: string): number {
    const directory = categoryDirectory(licenseCategory);
    if (!directory.exists) {
        return 0;
    }
    const freed = downloadedBytes(licenseCategory);
    directory.delete();
    return freed;
}

/** Bytes actually on disk, which is what an offer to free space has to report. */
export function downloadedBytes(licenseCategory: string): number {
    const directory = categoryDirectory(licenseCategory);
    if (!directory.exists) {
        return 0;
    }
    return directorySize(directory);
}

function directorySize(directory: Directory): number {
    return directory.list().reduce((total, entry) => {
        if (entry instanceof Directory) {
            return total + directorySize(entry);
        }
        return total + (entry.size ?? 0);
    }, 0);
}

/** Media files present locally that the manifest no longer declares. */
export function orphanMediaFiles(
    licenseCategory: string,
    declaredUrls: string[],
): File[] {
    const directory = mediaDirectory(licenseCategory);
    if (!directory.exists) {
        return [];
    }
    const declared = new Set(declaredUrls.map(mediaFileName));
    return directory
        .list()
        .filter((entry): entry is File => entry instanceof File)
        .filter((file) => !declared.has(file.name));
}

export function availableDiskSpace(): number {
    return Paths.availableDiskSpace;
}
