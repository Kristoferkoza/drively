const ACTIVE_SESSION_STORAGE_KEY_PREFIX = 'active-exam-session-id';

const getActiveSessionStorageKey = (
    licenseCategoryCode: string,
    scope: string,
) => `${ACTIVE_SESSION_STORAGE_KEY_PREFIX}:${scope}:${licenseCategoryCode}`;

const getLocalStorage = () => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.localStorage;
};

export const getActiveExamSessionId = (
    licenseCategoryCode: string,
    scope = 'authenticated',
) => {
    try {
        return (
            getLocalStorage()?.getItem(
                getActiveSessionStorageKey(licenseCategoryCode, scope),
            ) ?? null
        );
    } catch {
        return null;
    }
};

export const setActiveExamSessionId = (
    licenseCategoryCode: string,
    sessionId: string,
    scope = 'authenticated',
) => {
    try {
        getLocalStorage()?.setItem(
            getActiveSessionStorageKey(licenseCategoryCode, scope),
            sessionId,
        );
    } catch {
        // Keeping the session in React state is enough for the current page view.
    }
};

export const clearActiveExamSessionId = (
    licenseCategoryCode: string,
    scope = 'authenticated',
) => {
    try {
        getLocalStorage()?.removeItem(
            getActiveSessionStorageKey(licenseCategoryCode, scope),
        );
    } catch {
        // Nothing to clean up if storage is unavailable.
    }
};
