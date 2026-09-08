import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';

import { useQueryClient } from '@tanstack/react-query';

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
    const queryClient = useQueryClient();
    const [status, setStatus] = useState<Status>('loading');
    const [storageFailed, setStorageFailed] = useState(false);

    // On cold start, trust stored tokens for routing; the first authenticated
    // request validates them and signs out if the refresh is dead. A rejected
    // read counts as "no token": with no catch, a keystore that refuses left
    // `status` on 'loading' forever and both layouts rendered null, a white
    // screen whose only exit was uninstalling the app.
    const readTokens = useCallback(() => {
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
            retryStorage: () => {
                setStatus('loading');
                readTokens();
            },
            signIn: async (email, password) => {
                await apiLogin(email, password);
                setStorageFailed(false);
                setStatus('authenticated');
            },
            signOut: async () => {
                try {
                    await apiLogout();
                } finally {
                    // The query cache is one process-wide singleton shared by
                    // every account that signs in on this device, so without
                    // this the next person could briefly see the previous
                    // account's data. In `finally`, so a keystore failure
                    // clearing tokens cannot skip it.
                    queryClient.clear();
                    setStatus('guest');
                }
            },
        }),
        [status, storageFailed, readTokens, queryClient],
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
