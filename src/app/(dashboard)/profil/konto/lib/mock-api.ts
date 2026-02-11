import 'server-only';

import { exampleUserAccount } from './constants';
import type { UserAccount } from './schemas';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// In-memory mock "DB" (later replace with real API)
const mockAccount: UserAccount = exampleUserAccount;

/**
 * Mock: replace with a real fetch later.
 */
export async function getUserAccountMock(): Promise<UserAccount> {
    await sleep(250);
    return mockAccount;
}
