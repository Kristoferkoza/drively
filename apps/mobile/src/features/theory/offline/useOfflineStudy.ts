import { useMemo } from 'react';

import { evaluateOfflineAccess, type OfflineAccess } from './access';
import { readOfflineCatalog, type OfflineCatalog } from './catalog';
import { readState, type OfflineState } from './storage';

export type OfflineStudy = {
    /** What this device downloaded, or null when it downloaded nothing. */
    state: OfflineState | null;
    access: OfflineAccess | null;
    /** The package to study from, or null when it is not needed or not usable. */
    catalog: OfflineCatalog | null;
};

const NOTHING_DOWNLOADED: OfflineStudy = {
    state: null,
    access: null,
    catalog: null,
};

/**
 * What the phone can offer without a network.
 *
 * `state` and `catalog` are deliberately separate answers: an expired
 * subscription still has a download, and saying so is the difference between
 * "your access ended" and a screen behaving as though nothing was ever
 * downloaded.
 *
 * The package is only opened when `disconnected` says it is needed. Reading it
 * parses the whole question catalog, and a screen that has a working server has
 * no reason to pay for that.
 */
export function useOfflineStudy(
    licenseCategory: string,
    disconnected: boolean,
): OfflineStudy {
    return useMemo(() => {
        const state = readState(licenseCategory);
        if (!state) {
            return NOTHING_DOWNLOADED;
        }
        const access = evaluateOfflineAccess(state);
        return {
            state,
            access,
            catalog:
                disconnected && access.state === 'valid'
                    ? readOfflineCatalog(licenseCategory, state)
                    : null,
        };
    }, [licenseCategory, disconnected]);
}
