import { Directory, File, Paths } from 'expo-file-system';

import type { CatalogBundle, ExamRules, MediaLayer } from './api';

// One directory per license category, because each category is its own catalog:
// its own questions, its own release sizes, and the user can delete one without
// touching the other.
const ROOT_DIRECTORY = 'theory-offline';
const BUNDLE_FILE = 'bundle.json';
const STATE_FILE = 'state.json';
const MEDIA_DIRECTORY = 'media';
/** An exam being taken offline, kept here so a reload cannot lose its answers. */
export const EXAM_FILE = 'exam.json';

/**
 * What "the downloaded catalog" means when it is deleted or measured.
 *
 * Everything else in the category directory belongs to the learner, not to the
 * catalog: the outbox holds answers already given and not yet sent.
 */
const PACKAGE_FILES = [BUNDLE_FILE, STATE_FILE, EXAM_FILE];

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
    /**
     * When the server was last reached. Separate from `downloadedAt` because the
     * download date is what the learner is shown, while this is what the
     * no-contact gate counts from; sharing one field made offline study expire
     * thirty days after the download however often the phone had checked in.
     */
    lastContactAt: string;
    layers: MediaLayer[];
    /** False while a paused download has not fetched everything it promised. */
    complete: boolean;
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
 * Asking the filesystem once per question would be two thousand calls to answer
 * a single question about the whole catalog.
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

/**
 * Delete the downloaded catalog for one category, and report the bytes freed.
 *
 * Named files rather than the whole directory, on purpose. Anything else living
 * here is the learner's own work waiting to reach the server, and "delete the
 * downloaded questions" must not mean "throw away the exam you solved on the
 * train". Deleting the directory did exactly that, and the sweep after an expired
 * subscription calls this too, so it would have happened without anyone asking.
 */
export function deleteDownload(licenseCategory: string): number {
    const freed = downloadedBytes(licenseCategory);
    const media = mediaDirectory(licenseCategory);
    if (media.exists) {
        media.delete();
    }
    PACKAGE_FILES.forEach((name) => removeCategoryFile(licenseCategory, name));
    return freed;
}

/** Bytes the catalog occupies, which is what an offer to free space has to report. */
export function downloadedBytes(licenseCategory: string): number {
    const media = mediaDirectory(licenseCategory);
    const text = PACKAGE_FILES.reduce((total, name) => {
        const file = new File(categoryDirectory(licenseCategory), name);
        return total + (file.exists ? (file.size ?? 0) : 0);
    }, 0);
    return (media.exists ? directorySize(media) : 0) + text;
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
