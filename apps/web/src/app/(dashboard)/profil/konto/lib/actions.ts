import 'server-only';

import { queryRequired } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { userAccountSchema, type UserAccount } from './schemas';

/**
 * Loads account metadata for the authenticated user from drively-backend.
 *
 * Required page data: a failed response reaches the route error boundary (a
 * transient backend error is shown as an error with a retry), rather than
 * dissolving into null. The old null-and-redirect turned every hiccup into a
 * false logout, because the caller read null as "not signed in". The dashboard
 * layout already guards authentication, so this fetch does not re-implement it.
 */
export async function getUserAccountAction(): Promise<UserAccount> {
    return queryRequired(authApiPaths.account.format(), userAccountSchema);
}
