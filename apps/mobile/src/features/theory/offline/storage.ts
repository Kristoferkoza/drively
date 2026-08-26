import { Directory, File, Paths } from 'expo-file-system';

import type { CatalogBundle, ExamRules, MediaLayer } from './api';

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
 *
 * `exam` travels with the download for the same reason: an exam drawn without a
 * network still has to follow the ministry's blueprint, and the blueprint only
 * ever arrives with a manifest.
 */
export type OfflineState = {
    releaseVersion: string;
    downloadedAt: string;
    layers: MediaLayer[];
    accessExpiresAt: string | null;
    highestSeenAt: string;
    exam: ExamRules;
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

/** Where a downloaded file actually is, which is the only address a device can load. */
export function mediaFileUri(
    licenseCategory: string,
    mediaUrl: string,
): string {
    return mediaFile(licenseCategory, mediaUrl).uri;
}

/**
 * Every media file present locally, from one directory listing.
 *
 * Asking `hasMediaFile` per question would be two thousand filesystem calls to
 * answer a single question about the whole catalog.
 */
export function downloadedMediaNames(licenseCategory: string): Set<string> {
    const directory = mediaDirectory(licenseCategory);
    if (!directory.exists) {
        return new Set();
    }
    return new Set(
        directory
            .list()
            .filter((entry): entry is File => entry instanceof File)
            .map((file) => file.name),
    );
}

export function prepareDirectories(licenseCategory: string): void {
    ensureDirectory(categoryDirectory(licenseCategory));
    ensureDirectory(mediaDirectory(licenseCategory));
}

/** Read one JSON file of the download, or null when it is absent or unreadable. */
export function readCategoryJson<T>(
    licenseCategory: string,
    fileName: string,
): T | null {
    const file = new File(categoryDirectory(licenseCategory), fileName);
    if (!file.exists) {
        return null;
    }
    try {
        return JSON.parse(file.textSync()) as T;
    } catch {
        return null;
    }
}

export function writeCategoryJson(
    licenseCategory: string,
    fileName: string,
    value: unknown,
): void {
    prepareDirectories(licenseCategory);
    new File(categoryDirectory(licenseCategory), fileName).write(
        JSON.stringify(value),
    );
}

export function removeCategoryFile(
    licenseCategory: string,
    fileName: string,
): void {
    const file = new File(categoryDirectory(licenseCategory), fileName);
    if (file.exists) {
        file.delete();
    }
}

export function writeBundle(
    licenseCategory: string,
    bundle: CatalogBundle,
): void {
    writeCategoryJson(licenseCategory, BUNDLE_FILE, bundle);
}

export function readBundle(licenseCategory: string): CatalogBundle | null {
    return readCategoryJson<CatalogBundle>(licenseCategory, BUNDLE_FILE);
}

export function writeState(licenseCategory: string, state: OfflineState): void {
    writeCategoryJson(licenseCategory, STATE_FILE, state);
}

export function readState(licenseCategory: string): OfflineState | null {
    const state = readCategoryJson<OfflineState>(licenseCategory, STATE_FILE);
    // A state written before the exam rules travelled with the download cannot
    // answer what the screens now ask of it, so it reads as absent. The next
    // download rewrites it and keeps every media file already on disk, because
    // those are skipped by name rather than fetched again.
    return state?.exam ? state : null;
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
