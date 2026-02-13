import { exampleProfileSecurity } from './mock';
import type { ChangePasswordInput, ProfileSecurityData } from './schemas';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getProfileSecurityMock =
    async (): Promise<ProfileSecurityData> => {
        await sleep(250);
        return exampleProfileSecurity;
    };

export const changePasswordMock = async (
    _payload: ChangePasswordInput,
): Promise<{ ok: true }> => {
    await sleep(350);
    return { ok: true };
};
