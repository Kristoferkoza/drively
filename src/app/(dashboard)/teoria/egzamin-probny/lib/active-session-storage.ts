const ACTIVE_SESSION_STORAGE_KEY_PREFIX = 'active-exam-session-id';

const getActiveSessionStorageKey = (licenseCategoryCode: string) =>
    `${ACTIVE_SESSION_STORAGE_KEY_PREFIX}:${licenseCategoryCode}`;

const getLocalStorage = () => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.localStorage;
};

export const getActiveExamSessionId = (licenseCategoryCode: string) => {
    try {
        return (
            getLocalStorage()?.getItem(
                getActiveSessionStorageKey(licenseCategoryCode),
            ) ?? null
        );
    } catch {
        return null;
    }
};

export const setActiveExamSessionId = (
    licenseCategoryCode: string,
    sessionId: string,
) => {
    try {
        getLocalStorage()?.setItem(
            getActiveSessionStorageKey(licenseCategoryCode),
            sessionId,
        );
    } catch {
        // Keeping the session in React state is enough for the current page view.
    }
};

export const clearActiveExamSessionId = (licenseCategoryCode: string) => {
    try {
        getLocalStorage()?.removeItem(
            getActiveSessionStorageKey(licenseCategoryCode),
        );
    } catch {
        // Nothing to clean up if storage is unavailable.
    }
};
