import type { DeleteAccountPayload } from './schemas';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const logoutMock = async (): Promise<{ ok: true }> => {
    await sleep(200);
    return { ok: true };
};

export const deleteAccountMock = async (
    _payload: DeleteAccountPayload,
): Promise<{ ok: true }> => {
    await sleep(350);
    return { ok: true };
};
