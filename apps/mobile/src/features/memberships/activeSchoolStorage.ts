import * as SecureStore from 'expo-secure-store';

import { BRAND_SLUG } from '@/lib/brand';

// Which school the user last worked in. Persisted so a multi-school user returns
// to the same school across launches. Not sensitive, but it lives next to the
// tokens in SecureStore for one storage surface.
const ACTIVE_SCHOOL_KEY = `${BRAND_SLUG}_active_school`;

export async function getActiveSchoolUuid(): Promise<string | null> {
    return SecureStore.getItemAsync(ACTIVE_SCHOOL_KEY);
}

export async function setActiveSchoolUuid(uuid: string): Promise<void> {
    await SecureStore.setItemAsync(ACTIVE_SCHOOL_KEY, uuid);
}

/** Signing out leaves nothing of the previous person on this device. */
export async function clearActiveSchoolUuid(): Promise<void> {
    await SecureStore.deleteItemAsync(ACTIVE_SCHOOL_KEY);
}
