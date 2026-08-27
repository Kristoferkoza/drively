import { isSweepable, recordContact } from './access';
import type { CatalogManifest } from './api';
import { removeWithdrawnMedia, removeWithdrawnQuestions } from './download';
import { salvageOfflineExam } from './examEngine';
import {
    deleteDownload,
    readState,
    writeState,
    type OfflineState,
} from './storage';

export type ManifestSync = {
    /** The download after maintenance, or null when there is none left. */
    state: OfflineState | null;
    /** Questions the ministry withdrew, removed from the package just now. */
    withdrawn: number;
};

/**
 * Everything contact with the server owes the downloaded package.
 *
 * One function because these things must happen together and at the same moment:
 * the manifest is the only thing that knows which questions still exist, when
 * paid access ends, and what the exam blueprint is. Whoever fetches a manifest
 * calls this, so "at the first contact with the network" is true wherever that
 * contact happens rather than only on the screen that used to own it.
 */
export function applyManifest(
    licenseCategory: string,
    manifest: CatalogManifest,
    now: Date = new Date(),
): ManifestSync {
    const current = readState(licenseCategory);
    if (!current) {
        return { state: null, withdrawn: 0 };
    }

    if (isSweepable(current, now)) {
        // Unusable for long enough that keeping hundreds of megabytes is just
        // occupying the phone. An exam still sitting here goes to the queue
        // first: the files are ours to reclaim, the answers are not.
        salvageOfflineExam(licenseCategory, now);
        deleteDownload(licenseCategory);
        return { state: null, withdrawn: 0 };
    }

    // A withdrawn question goes before any decision about downloading the rest:
    // the manifest is tens of kilobytes and the media are hundreds of megabytes.
    // Both halves matter, because a text-only question has no file to delete and
    // would otherwise go on being asked.
    const withdrawn = removeWithdrawnQuestions(licenseCategory, manifest);
    removeWithdrawnMedia(licenseCategory, manifest);

    // Contact is the only moment the expiry can be trusted, and it is what
    // restarts the no-contact clock. The exam rules ride along, because they are
    // only ever published here.
    const refreshed = {
        ...recordContact(current, manifest.accessExpiresAt, now),
        exam: manifest.exam,
    };
    writeState(licenseCategory, refreshed);
    return { state: refreshed, withdrawn };
}
