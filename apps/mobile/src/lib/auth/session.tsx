import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';

import { login as apiLogin, logout as apiLogout } from '@/lib/api/client';
import { getTokens } from '@/lib/auth/storage';

type Status = 'loading' | 'authenticated' | 'guest';

type SessionValue = {
    status: Status;
    /** The keystore refused to answer, so the session is a guess, not a fact. */
    storageFailed: boolean;
    retryStorage: () => void;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
    const [status, setStatus] = useState<Status>('loading');
    const [storageFailed, setStorageFailed] = useState(false);

    // On cold start, trust stored tokens for routing. The first authenticated
    // request validates them for real and signs out if the refresh is dead.
    //
    // A rejected read counts as "no token" rather than as nothing at all
    // (L26-MOB-B03). This promise had no catch, so a keystore that refuses -
    // Android after a restore from backup, iOS with Keychain error -34018 -
    // left `status` on 'loading' forever, and both layouts rendered `null` for
    // it. The result was a white screen with no text and no button, whose only
    // exit was uninstalling the app.
    const readTokens = useCallback(() => {
        setStatus('loading');
        getTokens()
            .then(({ access, refresh }) => {
                setStorageFailed(false);
                setStatus(access || refresh ? 'authenticated' : 'guest');
            })
            .catch(() => {
                setStorageFailed(true);
                setStatus('guest');
            });
    }, []);

    useEffect(() => {
        readTokens();
    }, [readTokens]);

    const value = useMemo<SessionValue>(
        () => ({
            status,
            storageFailed,
            retryStorage: readTokens,
            signIn: async (email, password) => {
                await apiLogin(email, password);
                setStorageFailed(false);
                setStatus('authenticated');
            },
            signOut: async () => {
                await apiLogout();
                setStatus('guest');
            },
        }),
        [status, storageFailed, readTokens],
    );

    return (
        <SessionContext.Provider value={value}>
            {children}
        </SessionContext.Provider>
    );
}

export function useSession(): SessionValue {
    const ctx = useContext(SessionContext);
    if (!ctx)
        throw new Error('useSession must be used within a SessionProvider');
    return ctx;
}
