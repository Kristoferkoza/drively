import { useEffect } from 'react';

import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

// The app-wide session rule: an unrecoverable AuthError signs the user out. Pass
// the query error, aggregating several with `??` on a multi-query screen.
export function useAuthErrorSignOut(error: unknown): void {
    const { signOut } = useSession();

    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);
}
