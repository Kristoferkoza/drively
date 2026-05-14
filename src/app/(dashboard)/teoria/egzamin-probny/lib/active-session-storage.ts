const ACTIVE_SESSION_STORAGE_KEY = 'active-mock-exam-session-id';

const getLocalStorage = () => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.localStorage;
};

export const getActiveMockExamSessionId = () => {
    try {
        return getLocalStorage()?.getItem(ACTIVE_SESSION_STORAGE_KEY) ?? null;
    } catch {
        return null;
    }
};

export const setActiveMockExamSessionId = (sessionId: string) => {
    try {
        getLocalStorage()?.setItem(ACTIVE_SESSION_STORAGE_KEY, sessionId);
    } catch {
        // Keeping the session in React state is enough for the current page view.
    }
};

export const clearActiveMockExamSessionId = () => {
    try {
        getLocalStorage()?.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    } catch {
        // Nothing to clean up if storage is unavailable.
    }
};
