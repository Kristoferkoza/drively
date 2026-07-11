import { useEffect } from 'react';

import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

// The app-wide session rule, extracted from every data screen: an unrecoverable
// AuthError (refresh expired/blacklisted) signs the user out and drops them back
// to login. Pass the query error (aggregate several with `??` on multi-query
// screens). Behaviour is identical to the per-screen effect it replaces.
export function useAuthErrorSignOut(error: unknown): void {
    const { signOut } = useSession();

    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);
}
