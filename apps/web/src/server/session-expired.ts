import 'server-only';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes/auth';

// The dashboard layout sends a visitor without a session to the login form. A
// session that dies between that check and a read has to land in the same
// place: anything else renders the refusal as data the account simply does not
// have. `redirect` throws, so this never returns and must not be wrapped in a
// try/catch.
export const redirectToLogin = async (): Promise<never> => {
    const pathname = (await headers()).get('x-pathname');
    redirect(createNextPathHref(authRoutes.login.format(), pathname));
};
