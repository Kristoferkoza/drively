import {
    createContext,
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
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
    const [status, setStatus] = useState<Status>('loading');

    // On cold start, trust stored tokens for routing. The first authenticated
    // request validates them for real and signs out if the refresh is dead.
    useEffect(() => {
        getTokens().then(({ access, refresh }) =>
            setStatus(access || refresh ? 'authenticated' : 'guest'),
        );
    }, []);

    const value = useMemo<SessionValue>(
        () => ({
            status,
            signIn: async (email, password) => {
                await apiLogin(email, password);
                setStatus('authenticated');
            },
            signOut: async () => {
                await apiLogout();
                setStatus('guest');
            },
        }),
        [status],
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
