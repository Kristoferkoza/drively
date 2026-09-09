import 'server-only';

import { queryRequired } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { userAccountSchema, type UserAccount } from './schemas';

// A failed response reaches the route error boundary rather than dissolving into
// null: the old null-and-redirect turned every hiccup into a false logout.
export async function getUserAccountAction(): Promise<UserAccount> {
    return queryRequired(authApiPaths.account.format(), userAccountSchema);
}
