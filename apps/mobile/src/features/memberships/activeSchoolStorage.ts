import * as SecureStore from 'expo-secure-store';

// Which school the user last worked in. Persisted so a multi-school user returns
// to the same school across launches. Not sensitive, but it lives next to the
// tokens in SecureStore for one storage surface.
const ACTIVE_SCHOOL_KEY = 'drively_active_school';

export async function getActiveSchoolUuid(): Promise<string | null> {
    return SecureStore.getItemAsync(ACTIVE_SCHOOL_KEY);
}

export async function setActiveSchoolUuid(uuid: string): Promise<void> {
    await SecureStore.setItemAsync(ACTIVE_SCHOOL_KEY, uuid);
}

export async function clearActiveSchoolUuid(): Promise<void> {
    await SecureStore.deleteItemAsync(ACTIVE_SCHOOL_KEY);
}
