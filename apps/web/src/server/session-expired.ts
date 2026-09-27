import 'server-only';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes/auth';

// A session that dies mid-render lands on the login form like one the layout caught,
// not as data the account lacks. `redirect` throws: never wrap this in try/catch.
export const redirectToLogin = async (): Promise<never> => {
    const pathname = (await headers()).get('x-pathname');
    redirect(createNextPathHref(authRoutes.login.format(), pathname));
};
